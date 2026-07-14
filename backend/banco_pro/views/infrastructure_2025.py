import json
import logging
from datetime import datetime

from django.db import transaction
from django.http import JsonResponse, QueryDict
from django.shortcuts import get_object_or_404
from django.views import View
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from banco_pro.models.infrastructure_2025 import DocumentAlt, FormProjectAlt
from banco_pro.serializers.infrastructure_2025 import DocumentAltSerializer, FormProjectAltSerializer
from banco_pro.services.permissions import can_access_owned_object, is_project_manager
from .project_fields import BLOCKED_FIELDS_PREFIX, FIELDS_TO_FETCH
from .pagination import paginate, paginated_response
from banco_pro.services.project_ids import build_project_id
from banco_pro.models.shared import PROJECT_STATUS_VALUES, normalize_project_status


logger = logging.getLogger(__name__)


def _normalize_project_status_row(row):
    row = dict(row)
    if 'estatus' in row:
        row['estatus'] = normalize_project_status(row['estatus'])
    return row


class ProjectAltView(View):
    """
    Equivalente a ProjectView, pero operando sobre FormProjectAlt.
    - GET /api/b/proyecto/                 -> lista (con defer/values)
    - GET /api/b/proyecto/<project_id>/    -> detalle (serializer)
    - POST /api/b/proyecto/                -> crear
    - PUT /api/b/proyecto/<project_id>/    -> actualizar (respeta campos bloqueados)
    - DELETE /api/b/proyecto/<project_id>/ -> eliminar
    """

    def get(self, request, project_id=None):
        if project_id:
            if not request.user.is_authenticated:
                return JsonResponse({'error': 'Autenticación requerida'}, status=401)
            project = get_object_or_404(FormProjectAlt, project_id=project_id)
            if not can_access_owned_object(request.user, project):
                return JsonResponse({'error': 'No autorizado'}, status=403)
            serializer = FormProjectAltSerializer(project)
            return JsonResponse(serializer.data, safe=False)
        else:
            projects = FormProjectAlt.objects.order_by('id').values(*FIELDS_TO_FETCH)
            page = paginate(request, projects)
            return paginated_response(page, [_normalize_project_status_row(project) for project in page.object_list])

    def post(self, request):
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            data = json.loads(request.body or "{}")
            # igual que en tu ProjectView original
            if request.user and request.user.is_authenticated:
                data['user'] = request.user.username
            serializer = FormProjectAltSerializer(data=data)
            if serializer.is_valid():
                serializer.save()
                return JsonResponse(
                    {'message': 'Project created successfully', 'project': serializer.data},
                    status=201
                )
            return JsonResponse(serializer.errors, status=400)
        except (json.JSONDecodeError, TypeError, ValueError):
            return JsonResponse({'error': 'Solicitud inválida'}, status=400)
        except Exception:
            logger.exception('Error al crear un proyecto de infraestructura')
            return JsonResponse({'error': 'No se pudo crear el proyecto'}, status=400)

    def put(self, request, project_id):
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            project = get_object_or_404(FormProjectAlt, project_id=project_id)
            data = json.loads(request.body or "{}")
            for key, value in data.items():
                if key == 'user':
                    continue
                if key == 'estatus':
                    value = normalize_project_status(value)
                    if value not in PROJECT_STATUS_VALUES:
                        return JsonResponse({'error': 'Estatus inválido'}, status=400)
                is_blocked = getattr(project, f"{BLOCKED_FIELDS_PREFIX}{key}", False)
                if not is_blocked and hasattr(project, key):
                    setattr(project, key, value)
            project.save()
            return JsonResponse({'message': 'Project updated successfully'})
        except (json.JSONDecodeError, TypeError, ValueError):
            return JsonResponse({'error': 'Solicitud inválida'}, status=400)
        except Exception:
            logger.exception('Error al actualizar el proyecto de infraestructura %s', project_id)
            return JsonResponse({'error': 'No se pudo actualizar el proyecto'}, status=400)

    def delete(self, request, project_id):
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            project = get_object_or_404(FormProjectAlt, project_id=project_id)
            project.delete()
            return JsonResponse({'message': 'Project deleted successfully'}, status=204)
        except FormProjectAlt.DoesNotExist:
            return JsonResponse({'error': 'Project not found'}, status=404)
        except Exception:
            logger.exception('Error al eliminar el proyecto de infraestructura %s', project_id)
            return JsonResponse({'error': 'No se pudo eliminar el proyecto'}, status=400)


def generate_project_id_alt(entity_type, entity_name, sector, current_year):
    """
    Genera project_id para la TABLA ALT (conteo con FormProjectAlt).
    Copia 1:1 de tu generate_project_id, cambiando el conteo al modelo ALT.
    """
    return build_project_id(
        FormProjectAlt,
        entity_type,
        entity_name,
        sector,
        current_year,
    )


@api_view(['POST'])
@transaction.atomic
def create_project_alt(request):
    """
    Equivalente a create_project, pero guardando en FormProjectAlt y usando generate_project_id_alt.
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
        return Response({'error': 'Faltan datos necesarios para generar el ID del proyecto.'},
                        status=status.HTTP_400_BAD_REQUEST)

    data['project_id'] = generate_project_id_alt(entity_type, entity_name, sector, current_year)
    if request.user and request.user.is_authenticated:
        data['user'] = request.user.username

    serializer = FormProjectAltSerializer(data=data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UpdateProjectAltView(APIView):
    """
    APIView para actualizar parcialmente un proyecto ALT (tabla form_project_alt).
    Replica tu UpdateProjectView, pero escribe en DocumentAlt.
    """
    parser_classes = [MultiPartParser, FormParser]

    def put(self, request, project_id):
        try:
            project = FormProjectAlt.objects.get(project_id=project_id)
        except FormProjectAlt.DoesNotExist:
            return Response({"error": "Project not found"}, status=status.HTTP_404_NOT_FOUND)

        if not can_access_owned_object(request.user, project):
            return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)

        data = request.data.copy()
        for field in list(data):
            if field in {'user', 'project_id', 'estatus'} or field.startswith(('isBlocked_', 'observacion_')):
                data.pop(field, None)

        serializer = FormProjectAltSerializer(project, data=data, partial=True)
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
                    DocumentAlt.objects.create(project=project, document_type=field_name, file=f)

        return Response(serializer.data, status=status.HTTP_200_OK)


class DocumentAltUploadView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    DOCUMENT_TYPE_ALIASES = {
        # Equivalencias directas y variantes posibles desde el front
        "estudios_factibilidad": "estudios_factibilidad",
        "analisis_alternativas": "analisis_alternativas",
        "validacion_normativa": "validacion_normativa",

        "liberacion_derecho_via": "liberacion_derecho_via",
        "analisis_costo_beneficio": "analisis_costo_beneficio",
        "proyecto_ejecutivo": "proyecto_ejecutivo",

        "manifestacion_impacto_ambiental": "manifestacion_impacto_ambiental",
        "fotografia_render_proyecto": "fotografia_render_proyecto",

        "otros_estudios": "otros_estudios",
    }



    def post(self, request, project_id, format=None):
        # 0) Proyecto ALT real por project_id de la URL
        project = get_object_or_404(FormProjectAlt, project_id=project_id)
        if not can_access_owned_object(request.user, project):
            return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)

        # 1) Normaliza document_type
        dtype = (request.data.get("document_type") or "").strip()
        if not dtype:
            return Response({"detail": "document_type es requerido"}, status=status.HTTP_400_BAD_REQUEST)
        dtype = self.DOCUMENT_TYPE_ALIASES.get(dtype, dtype)

        valid = {t for (t, _label) in getattr(DocumentAlt, "DOCUMENT_TYPE_CHOICES", [])}
        if valid and dtype not in valid:
            return Response({"detail": f"document_type inválido: '{dtype}'. Permitidos: {sorted(valid)}"},
                            status=status.HTTP_400_BAD_REQUEST)

        # 2) Archivos (uno o varios)
        files = request.FILES.getlist("file") or request.FILES.getlist("files")
        if not files:
            return Response({"detail": "file es requerido (uno o varios)"}, status=status.HTTP_400_BAD_REQUEST)

        # 3) Blindaje: NO permitir que un 'project' arbitrario del front interfiera
        if isinstance(request.data, QueryDict):
            mutable = request.data._mutable
            try:
                request.data._mutable = True
                request.data.pop('project', None)   # <- ignorar si viene basura como 'qqqq'
            finally:
                request.data._mutable = mutable

        # 4) Crear siempre en DocumentAlt con el 'project' correcto
        created = []
        for f in files:
            obj = DocumentAlt.objects.create(project=project, document_type=dtype, file=f)
            created.append(DocumentAltSerializer(obj, context={"request": request}).data)

        return Response(created if len(created) > 1 else created[0], status=status.HTTP_201_CREATED)




# ---------------------------------------------
# Vista para listar y crear CedulaRegistro
# ---------------------------------------------
