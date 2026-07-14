from django.urls import path

from banco_pro.views.investment import (
    AnexosProyectoListView,
    CedulaRegistroDetailUpdateDeleteView,
    CedulaRegistroListCreateView,
    ProjectIdListView,
    cobertura_proyecto,
    cual_propuesta,
    proyectos_por_unidad_responsable,
    proyectos_por_usuario,
    proyectos_totales,
    propuesta_campana,
)


urlpatterns = [
    path('cedulas/', CedulaRegistroListCreateView.as_view(), name='cedula-list-create'),
    path(
        'cedulas/<str:projInvestment_id>/',
        CedulaRegistroDetailUpdateDeleteView.as_view(),
        name='cedula-detail-update-delete',
    ),
    path('api/proyectos_totales/', proyectos_totales, name='proyectos_totales'),
    path(
        'api/proyectos_por_unidad_responsable/',
        proyectos_por_unidad_responsable,
        name='proyectos_por_unidad_responsable',
    ),
    path('api/proyectos_por_usuario/', proyectos_por_usuario, name='proyectos_por_usuario'),
    path('api/propuesta_campana/', propuesta_campana, name='propuesta_campana'),
    path('api/cual_propuesta/', cual_propuesta, name='cual_propuesta'),
    path('api/cobertura_proyecto/', cobertura_proyecto, name='cobertura_proyecto'),
    path('api/proj-ids/', ProjectIdListView.as_view(), name='project_id_list'),
    path('todos-anexos/', AnexosProyectoListView.as_view(), name='todos-anexos'),
    path(
        'cedulas/anexos/<projInvestment_id>/',
        AnexosProyectoListView.as_view(),
        name='anexos-proyecto',
    ),
]

