import json
import logging
import unicodedata
from datetime import datetime
from pathlib import Path

from PIL import Image, UnidentifiedImageError

from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views import View
from django.views.generic import TemplateView
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .project_fields import BLOCKED_FIELDS_PREFIX, FIELDS_TO_FETCH
from .pagination import paginate, paginated_response
from banco_pro.models.projects import Document, FormProject
from banco_pro.serializers.projects import BulkCreateProjectSerializer, DocumentSerializer, FormProjectSerializer
from banco_pro.services.project_ids import build_project_id
from banco_pro.services.permissions import can_access_owned_object, is_project_manager, is_responsable
from banco_pro.models.shared import PROJECT_STATUS_VALUES, normalize_project_status


logger = logging.getLogger(__name__)

VALIDATOR_EVIDENCE_TYPE = 'evidencia_reporte_validador'
VALIDATOR_EVIDENCE_IMAGE_EXTENSIONS = {
    '.bmp', '.gif', '.jpeg', '.jpg', '.png', '.tif', '.tiff', '.webp',
}
MUNICIPAL_VIEW_GROUPS = {'territorial', 'regional', 'municipal', 'region', 'municipio', 'visor-regional', 'visor-municipal'}


def _normalize_municipality(value):
    return ''.join(
        character for character in unicodedata.normalize('NFD', str(value or '').lower())
        if unicodedata.category(character) != 'Mn'
    ).strip()


def _can_view_municipal_project(user, project):
    groups = set(user.groups.values_list('name', flat=True))
    if not any(group in MUNICIPAL_VIEW_GROUPS or group.startswith(('regional-', 'municipal-', 'region-', 'municipio-', 'visor-regional-', 'visor-municipal-')) for group in groups):
        return False

    municipality = _normalize_municipality(getattr(getattr(user, 'profile', None), 'municipality', ''))
    project_municipalities = project.municipio if isinstance(project.municipio, list) else [project.municipio]
    return bool(municipality) and municipality in {_normalize_municipality(value) for value in project_municipalities}


def _validator_evidence_error(uploaded_file):
    extension = Path(uploaded_file.name).suffix.lower()

    if extension == '.pdf':
        signature = uploaded_file.read(5)
        uploaded_file.seek(0)
        return None if signature == b'%PDF-' else 'El archivo PDF no es válido.'

    if extension not in VALIDATOR_EVIDENCE_IMAGE_EXTENSIONS:
        return 'Solo se permiten archivos de imagen o PDF.'

    try:
        Image.open(uploaded_file).verify()
        uploaded_file.seek(0)
        return None
    except (Image.DecompressionBombError, UnidentifiedImageError, OSError, ValueError):
        uploaded_file.seek(0)
        return 'El archivo de imagen no es válido.'


def _normalize_project_status_row(row):
    row = dict(row)
    if 'estatus' in row:
        row['estatus'] = normalize_project_status(row['estatus'])
    return row


def ver_proyectos_tabla(request):
    """
    Vista que retorna una lista de proyectos filtrados por estatus.

    Retorna un JSON con los campos: project_id, nombre_proyecto, estatus, porcentaje_avance y observaciones.
    """
    proyectos = FormProject.objects.filter(
        estatus__in=[*PROJECT_STATUS_VALUES, 'Atendido', 'En Proceso', 'Registrado']
    ).values(
        'project_id', 'nombre_proyecto', 'estatus', 'porcentaje_avance', 'observaciones'
    ).order_by('id')
    page = paginate(request, proyectos)
    return paginated_response(page, [_normalize_project_status_row(project) for project in page.object_list])

def ver_proyectos_tabla_admin(request):
    """
    Vista que retorna una lista de todos los proyectos, mostrando todos los campos del modelo
    excepto aquellos que comienzan con 'isBlocked' o 'observacion',
    y reemplazando el campo 'user' (y cualquier campo que sea una instancia de User) por el nombre de usuario.
    """
    if not is_project_manager(request.user):
        return JsonResponse({'error': 'No autorizado'}, status=403)

    proyectos = FormProject.objects.all().select_related('user').order_by('id')
    page = paginate(request, proyectos)
    resultado = []
    
    for proyecto in page.object_list:
        datos = {}
        for field in proyecto._meta.fields:
            field_name = field.name
            # Excluir campos que comienzan con 'isBlocked' o 'observacion'
            if field_name.startswith('isBlocked') or field_name.startswith('observacion'):
                continue
            value = getattr(proyecto, field_name)
            # Si es el campo 'user' o una instancia de User, se reemplaza por el username
            if field_name == 'user' or isinstance(value, User):
                datos[field_name] = proyecto.user.username
            elif field_name == 'estatus':
                datos[field_name] = normalize_project_status(value)
            else:
                datos[field_name] = value
        resultado.append(datos)
        
    return paginated_response(page, resultado)



@login_required
def ver_proyectos_usuario(request):
    """
    Vista que retorna los proyectos asociados al usuario autenticado.

    Retorna un JSON con los campos:
      - isBlocked_project
      - estatus
      - project_id
      - nombre_proyecto
      - porcentaje_avance
      - observaciones
    """
    user = request.user
    proyectos = FormProject.objects.filter(user=user).values(
        'isBlocked_project','estatus' , 'project_id', 'nombre_proyecto', 'estatus', 'porcentaje_avance', 'observaciones'
    )
    return JsonResponse([_normalize_project_status_row(project) for project in proyectos], safe=False)


class BulkCreateProjects(APIView):
    """
    APIView para la creación masiva de proyectos.
    
    Método POST:
      - Recibe una lista de objetos JSON.
      - Utiliza el serializer BulkCreateProjectSerializer para validar y guardar los proyectos.
      - Retorna los datos de los proyectos creados o errores de validación.
    """
    def post(self, request, *args, **kwargs):
        if not is_project_manager(request.user):
            return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)
        if not isinstance(request.data, list):
            return Response({"error": "Se esperaba una lista de objetos"}, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = BulkCreateProjectSerializer(data=request.data, many=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@staff_member_required
def project_list_view(request):
    """
    Vista accesible solo para staff que renderiza una plantilla HTML con la lista completa de proyectos.
    """
    projects = FormProject.objects.all()
    return render(request, 'project_list.html', {'projects': projects})

def redirect_to_home(request):
    """
    Vista que redirige a la página de inicio.
    """
    return redirect('/')


# Constantes para la obtención de campos y prefijos de bloqueo y observación.

class ProjectView(View):
    """
    Vista basada en clases para la gestión de proyectos.
    
    Soporta los siguientes métodos:
      - GET:
          * Si se provee 'project_id', retorna el detalle de un proyecto.
          * Si no se provee, retorna una lista de proyectos con campos definidos.
      - POST:
          * Crea un nuevo proyecto utilizando FormProjectSerializer.
      - PUT:
          * Actualiza un proyecto existente (considerando campos bloqueados).
      - DELETE:
          * Elimina un proyecto según su 'project_id'.
    """

    def get(self, request, project_id=None):
        """
        Maneja la solicitud GET.
        
        Parámetros:
          - project_id (opcional): Si se provee, retorna los detalles de ese proyecto.
        
        Retorna:
          - JSON con los datos del proyecto o la lista de proyectos.
        """
        if project_id:
            if not request.user.is_authenticated:
                return JsonResponse({'error': 'Autenticación requerida'}, status=401)
            project = get_object_or_404(FormProject, project_id=project_id)
            if not can_access_owned_object(request.user, project) and not _can_view_municipal_project(request.user, project):
                return JsonResponse({'error': 'No autorizado'}, status=403)
            serializer = FormProjectSerializer(project)
            return JsonResponse(serializer.data, safe=False)
        else:
            projects = FormProject.objects.order_by('id')
            project_ids = [value for value in request.GET.get('project_ids', '').split(',') if value]
            if project_ids:
                projects = projects.filter(project_id__in=project_ids)
            projects = projects.values(*FIELDS_TO_FETCH)
            page = paginate(request, projects)
            return paginated_response(page, [_normalize_project_status_row(project) for project in page.object_list])

    def post(self, request):
        """
        Maneja la solicitud POST para crear un nuevo proyecto.
        
        Procedimiento:
          - Convierte el cuerpo de la solicitud a JSON.
          - Agrega el usuario actual (username) a los datos.
          - Valida y guarda el proyecto mediante FormProjectSerializer.
        """
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            data = json.loads(request.body)
            data['user'] = request.user.username  # Agregar el usuario actual
            serializer = FormProjectSerializer(data=data)
            if serializer.is_valid():
                serializer.save()
                return JsonResponse({'message': 'Project created successfully', 'project': serializer.data}, status=201)
            return JsonResponse(serializer.errors, status=400)
        except (json.JSONDecodeError, TypeError, ValueError):
            return JsonResponse({'error': 'Solicitud inválida'}, status=400)
        except Exception:
            logger.exception('Error al crear un proyecto')
            return JsonResponse({'error': 'No se pudo crear el proyecto'}, status=400)

    from django.contrib.auth.models import User  # Asegúrate de tener importado el modelo User

    def put(self, request, project_id):
        """
        Maneja la solicitud PUT para actualizar un proyecto existente.
        Se omite la actualización del campo 'user' para evitar errores de asignación.
        """
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            project = get_object_or_404(FormProject, project_id=project_id)
            data = json.loads(request.body)
            for key, value in data.items():
                # Evitamos actualizar el campo 'user'
                if key == 'user':
                    continue
                if key == 'estatus':
                    value = normalize_project_status(value)
                if hasattr(project, key):
                    setattr(project, key, value)
            project.save()
            return JsonResponse({'message': 'Project updated successfully'})
        except (json.JSONDecodeError, TypeError, ValueError):
            return JsonResponse({'error': 'Solicitud inválida'}, status=400)
        except Exception:
            logger.exception('Error al actualizar el proyecto %s', project_id)
            return JsonResponse({'error': 'No se pudo actualizar el proyecto'}, status=400)

    def delete(self, request, project_id):
        """
        Maneja la solicitud DELETE para eliminar un proyecto.
        
        Procedimiento:
          - Obtiene el proyecto a través de 'project_id'.
          - Elimina el proyecto y retorna un mensaje de éxito.
          - En caso de no encontrar el proyecto, retorna error 404.
        """
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            project = get_object_or_404(FormProject, project_id=project_id)
            project.delete()
            return JsonResponse({'message': 'Project deleted successfully'}, status=204)
        except FormProject.DoesNotExist:
            return JsonResponse({'error': 'Project not found'}, status=404)
        except Exception:
            logger.exception('Error al eliminar el proyecto %s', project_id)
            return JsonResponse({'error': 'No se pudo eliminar el proyecto'}, status=400)


def generate_project_id(entity_type, entity_name, sector, current_year):
    """
    Función para generar el 'project_id' de un proyecto.
    
    Parámetros:
      - entity_type: Tipo de entidad (ej. Dependencia, Organismo, etc.).
      - entity_name: Nombre de la entidad, determinado según el tipo.
      - sector: Sector del proyecto.
      - current_year: Año actual.
    
    Procedimiento:
      - Obtiene la sigla de la entidad y el código del sector.
      - Calcula un número consecutivo basado en la cantidad de proyectos creados en el año.
      - Concatena los elementos para formar el 'project_id'.
    
    Retorna:
      - El 'project_id' generado.
    """
    return build_project_id(
        FormProject,
        entity_type,
        entity_name,
        sector,
        current_year,
    )

@api_view(['POST'])
@transaction.atomic
def create_project(request):
    """
    API endpoint para crear un nuevo proyecto.
    
    Procedimiento:
      - Obtiene el año actual.
      - Extrae 'tipo_entidad', y según éste obtiene el nombre de la entidad ('dependencia', 'organismo' o 'municipio_ayuntamiento').
      - Verifica que existan 'tipo_entidad', 'entity_name' y 'sector'; de lo contrario retorna un error.
      - Genera el 'project_id' mediante la función generate_project_id.
      - Agrega el usuario autenticado a los datos.
      - Valida y guarda el proyecto utilizando FormProjectSerializer.
    
    Retorna:
      - Los datos del proyecto creado o errores de validación.
    """
    current_year = datetime.now().year
    data = request.data.copy()
    entity_type = data.get('tipo_entidad')
    mapping = {
        'Dependencia': data.get('dependencia'),
        'Organismo': data.get('organismo'),
        'Ayuntamiento': data.get('municipio_ayuntamiento')
    }
    entity_name = mapping.get(entity_type, None)
    sector = data.get('sector')

    if not entity_type or not entity_name or not sector:
        return Response({'error': 'Faltan datos necesarios para generar el ID del proyecto.'}, status=status.HTTP_400_BAD_REQUEST)

    project_id = generate_project_id(entity_type, entity_name, sector, current_year)
    data['project_id'] = project_id

    data['user'] = request.user.username  # Añadir el ID del usuario autenticado
    serializer = FormProjectSerializer(data=data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ReactAppView(TemplateView):
    """
    Vista que renderiza la aplicación React.
    
    - Renderiza el template 'index.html', que generalmente carga la aplicación frontend.
    """
    template_name = "index.html"

class UpdateProjectView(APIView):
    """
    APIView para actualizar un proyecto de forma parcial.
    
    Método PUT:
      - Busca el proyecto a través de 'project_id'.
      - Valida y actualiza el proyecto utilizando FormProjectSerializer de manera parcial.
      - Retorna los datos actualizados o errores de validación.
    """
    parser_classes = [MultiPartParser, FormParser]

    def put(self, request, project_id):
        try:
            project = FormProject.objects.get(project_id=project_id)
        except FormProject.DoesNotExist:
            return Response({"error": "Project not found"}, status=status.HTTP_404_NOT_FOUND)

        if not can_access_owned_object(request.user, project):
            return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)

        data = request.data.copy()
        for field in list(data):
            if field in {'user', 'project_id', 'estatus'} or field.startswith(('isBlocked_', 'observacion_')):
                data.pop(field, None)

        serializer = FormProjectSerializer(project, data=data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            project = serializer.save()
            for field_name in [
            'estudios_factibilidad',
            'analisis_alternativas',
            'validacion_normativa',
            'liberacion_derecho_via',
            'analisis_costo_beneficio',
            'proyecto_ejecutivo',
            'manifestacion_impacto_ambiental',
            'fotografia_render_proyecto',
            'otros_estudios',
            ]:
                for f in request.FILES.getlist(field_name):
                    Document.objects.create(project=project, document_type=field_name, file=f)

        return Response(serializer.data, status=status.HTTP_200_OK)


# Django view para cerrar sesión

class DocumentUploadView(APIView):
    """
    API endpoint para subir documentos a un proyecto específico.
    """
    parser_classes = (MultiPartParser, FormParser)
    
    def post(self, request, project_id, format=None):
        # Se busca el proyecto mediante project_id
        project = get_object_or_404(FormProject, project_id=project_id)
        if not can_access_owned_object(request.user, project):
            return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)
        
        document_type = request.data.get('document_type')
        if document_type == VALIDATOR_EVIDENCE_TYPE:
            if not is_responsable(request.user):
                return Response({"error": "Solo el rol responsable puede subir estas evidencias."}, status=status.HTTP_403_FORBIDDEN)

            uploaded_file = request.FILES.get('file')
            if not uploaded_file:
                return Response({"file": ["Selecciona un archivo."]}, status=status.HTTP_400_BAD_REQUEST)

            validation_error = _validator_evidence_error(uploaded_file)
            if validation_error:
                return Response({"file": [validation_error]}, status=status.HTTP_400_BAD_REQUEST)

            with transaction.atomic():
                project = FormProject.objects.select_for_update().get(pk=project.pk)
                evidence_count = project.documents.filter(document_type=VALIDATOR_EVIDENCE_TYPE).count()
                if evidence_count >= 5:
                    return Response(
                        {"file": ["El proyecto ya tiene el máximo de 5 evidencias."]},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                serializer = DocumentSerializer(data=request.data)
                if serializer.is_valid():
                    serializer.save(project=project)
                    return Response(serializer.data, status=status.HTTP_201_CREATED)
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        serializer = DocumentSerializer(data=request.data)
        
        if serializer.is_valid():
            serializer.save(project=project)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ValidatorEvidenceDeleteView(APIView):
    def delete(self, request, project_id, document_id, format=None):
        if not is_responsable(request.user):
            return Response({"error": "Solo el rol responsable puede eliminar estas evidencias."}, status=status.HTTP_403_FORBIDDEN)

        document = get_object_or_404(
            Document,
            id=document_id,
            project__project_id=project_id,
            document_type=VALIDATOR_EVIDENCE_TYPE,
        )
        document.file.delete(save=False)
        document.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
