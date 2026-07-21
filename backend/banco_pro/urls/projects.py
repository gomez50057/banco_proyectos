from django.urls import path

from banco_pro.views.projects import (
    BulkCreateProjects,
    DocumentUploadView,
    ValidatorEvidenceDeleteView,
    ProjectView,
    UpdateProjectView,
    create_project,
    project_list_view,
    ver_proyectos_tabla_admin,
    ver_proyectos_usuario,
)


urlpatterns = [
    path('admin/projects/', project_list_view, name='project-list'),
    path('guardar-proyecto/', create_project, name='create_project'),
    path('masivacarga/', BulkCreateProjects.as_view(), name='bulk-create-projects'),
    path('ver-proyectos-tabla/', ProjectView.as_view(), name='ver-proyectos-tabla'),
    path('proyecto/', ProjectView.as_view(), name='project-create'),
    path('proyecto/<str:project_id>/', ProjectView.as_view(), name='project-detail'),
    path('update-project/<str:project_id>/', UpdateProjectView.as_view(), name='update-project'),
    path('projects/<str:project_id>/upload-document/', DocumentUploadView.as_view(), name='upload-document'),
    path('projects/<str:project_id>/validator-evidence/<int:document_id>/', ValidatorEvidenceDeleteView.as_view(), name='validator-evidence-delete'),
    path('ver-proyectos-usuario/', ver_proyectos_usuario, name='ver_proyectos_usuario'),
    path('ver-proyectos-tabla-admin/', ver_proyectos_tabla_admin, name='ver_proyectos_tabla_admin'),
]
