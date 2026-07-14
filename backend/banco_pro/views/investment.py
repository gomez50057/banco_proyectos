from datetime import datetime
from functools import wraps

from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.views import APIView

from banco_pro.models.investment import AnexoProyecto, CedulaRegistro
from banco_pro.serializers.investment import AnexoProyectoSerializer, CedulaRegistroSerializer
from banco_pro.services.investment_ids import generate_proj_investment_id
from banco_pro.services.permissions import is_project_manager


def project_manager_required(view):
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not is_project_manager(request.user):
            return Response({'error': 'No autorizado'}, status=status.HTTP_403_FORBIDDEN)
        return view(request, *args, **kwargs)
    return wrapped


class CedulaRegistroListCreateView(generics.ListCreateAPIView):
    queryset = CedulaRegistro.objects.select_related('user').all()  # Utilizamos select_related para traer el user
    serializer_class = CedulaRegistroSerializer
    lookup_field = 'projInvestment_id'

    def get_queryset(self):
        """
        Sobrescribimos get_queryset para permitir el filtrado opcional por usuario.
        """
        queryset = super().get_queryset()

        # Si el usuario está autenticado y no es staff o admin, filtrar por el usuario
        if not is_project_manager(self.request.user):
            queryset = queryset.filter(user=self.request.user)

        return queryset

    @transaction.atomic
    def perform_create(self, serializer):
        # Obtener los datos necesarios para generar el ID
        unidad_responsable = serializer.validated_data.get('unidad_responsable')
        fecha_registro = serializer.validated_data.get('fecha_registro') or datetime.now().date()

        # Generar el ID del proyecto
        proj_investment_id = generate_proj_investment_id(unidad_responsable, fecha_registro)

        # Guardar el registro con el ID generado, asignando el usuario autenticado
        cedula_registro = serializer.save(projInvestment_id=proj_investment_id, user=self.request.user)

        # Procesar la carga de múltiples archivos para los anexos
        self.save_anexos(self.request.FILES, cedula_registro)

    def save_anexos(self, files, cedula_registro):
        # Aquí procesamos los archivos adjuntos
        for file_key in files:
            for file in files.getlist(file_key):
                AnexoProyecto.objects.create(cedula=cedula_registro, archivo=file, tipo_anexo=file_key)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Llamar a perform_create para generar y guardar el ID
        self.perform_create(serializer)

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

# Vista para obtener, actualizar y eliminar un registro específico
class CedulaRegistroDetailUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    queryset = CedulaRegistro.objects.select_related('user').all()
    serializer_class = CedulaRegistroSerializer
    lookup_field = 'projInvestment_id'

    def get_queryset(self):
        queryset = super().get_queryset()
        if not is_project_manager(self.request.user):
            queryset = queryset.filter(user=self.request.user)
        return queryset

    @transaction.atomic
    def perform_update(self, serializer):
        # Actualizar la cédula existente
        cedula_registro = serializer.save()

        # Procesar la carga de nuevos archivos en caso de que se actualicen
        self.save_anexos(self.request.FILES, cedula_registro)

    def save_anexos(self, files, cedula_registro):
        """
        Función para manejar la actualización de anexos.
        """
        anexo_fields = [
            'estudios_factibilidad', 'analisis_alternativas', 'validacion_normativa',
            'liberacion_derecho_via', 'analisis_costo_beneficio', 'expediente_tecnico_docu',
            'proyecto_ejecutivo', 'manifestacion_impacto_ambiental', 'fotografia_render_proyecto',
            'otros_estudios'
        ]

        for field in anexo_fields:
            if field in files:
                for file in files.getlist(field):
                    # Crear nuevos anexos asociados a la cédula
                    AnexoProyecto.objects.create(
                        cedula=cedula_registro,
                        tipo_anexo=field,
                        archivo=file
                    )



@api_view(['GET'])
@project_manager_required
def proyectos_totales(request):
    total_proyectos = CedulaRegistro.objects.count()
    return Response({'total_proyectos': total_proyectos}, status=status.HTTP_200_OK)

@api_view(['GET'])
@project_manager_required
def proyectos_por_unidad_responsable(request):
    data = CedulaRegistro.objects.values('unidad_responsable').annotate(total=Count('unidad_responsable')).order_by('-total')
    return Response(data, status=status.HTTP_200_OK)

@api_view(['GET'])
@project_manager_required
def proyectos_por_usuario(request):
    data = CedulaRegistro.objects.values('user__username').annotate(total=Count('user')).order_by('-total')
    return Response(data, status=status.HTTP_200_OK)

@api_view(['GET'])
@project_manager_required
def propuesta_campana(request):
    # Usamos Q para hacer una consulta insensible a mayúsculas/minúsculas y tildes
    si_count = CedulaRegistro.objects.filter(Q(propuesta_campana__iexact='si') | Q(propuesta_campana__iexact='sí')).count()
    no_count = CedulaRegistro.objects.filter(propuesta_campana__iexact='no').count()
    return Response({'Si': si_count, 'No': no_count}, status=status.HTTP_200_OK)


@api_view(['GET'])
@project_manager_required
def cual_propuesta(request):
    data = CedulaRegistro.objects.values('cual_propuesta').annotate(total=Count('cual_propuesta')).order_by('-total')
    return Response(data, status=status.HTTP_200_OK)

@api_view(['GET'])
@project_manager_required
def cobertura_proyecto(request):
    data = CedulaRegistro.objects.values('cobertura').annotate(total=Count('cobertura')).order_by('-total')
    return Response(data, status=status.HTTP_200_OK)


class ProjectIdListView(APIView):

    def get(self, request, *args, **kwargs):
        project_ids = CedulaRegistro.objects.all()
        if not is_project_manager(request.user):
            project_ids = project_ids.filter(user=request.user)

        return Response({'project_ids': list(project_ids.values_list('projInvestment_id', flat=True))})



class AnexosProyectoListView(generics.ListAPIView):
    serializer_class = AnexoProyectoSerializer

    def get_queryset(self):
        projInvestment_id = self.kwargs.get('projInvestment_id')

        if projInvestment_id:
            # Verificamos si hay más de un anexo relacionado con la cédula y los obtenemos todos
            cedulas = CedulaRegistro.objects.all()
            if not is_project_manager(self.request.user):
                cedulas = cedulas.filter(user=self.request.user)
            cedula = get_object_or_404(cedulas, projInvestment_id=projInvestment_id)
            return AnexoProyecto.objects.filter(cedula=cedula)
        else:
            queryset = AnexoProyecto.objects.select_related('cedula')
            if not is_project_manager(self.request.user):
                queryset = queryset.filter(cedula__user=self.request.user)
            return queryset
