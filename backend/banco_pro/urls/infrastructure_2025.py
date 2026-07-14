from django.urls import path

from banco_pro.views.infrastructure_2025 import (
    DocumentAltUploadView,
    ProjectAltView,
    UpdateProjectAltView,
    create_project_alt,
)


urlpatterns = [
    path('api/b/proyecto/', ProjectAltView.as_view(), name='project-b-list-create'),
    path('api/b/proyecto/<str:project_id>/', ProjectAltView.as_view(), name='project-b-detail'),
    path('api/b/create-project/', create_project_alt, name='project-b-create-id'),
    path('api/b/update-project/<str:project_id>/', UpdateProjectAltView.as_view(), name='project-b-update'),
    path(
        'api/b/projects/<str:project_id>/upload-document/',
        DocumentAltUploadView.as_view(),
        name='project-b-upload',
    ),
]

