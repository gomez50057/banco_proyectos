from django.contrib.admin import AdminSite
from django.shortcuts import redirect
from django.urls import reverse

from .admin.projects import DocumentAdmin, FormProjectAdmin
from .models import Document, FormProject


PROJECT_ADMIN_ALLOWED_USERS = [
    'myadmin',
    'edit',
    'fer.proyectos',
    'armando.proyectos',
    'godo.proyectos',
    'Thanos.proyectos',
    'Mau_astarotte',
    'brenda_proyectos',
]


class ProjectAdminSite(AdminSite):
    site_header = 'Administración de Proyectos'
    site_title = 'Proyectos'
    index_title = 'Panel de proyectos'
    empty_value_display = 'Sin información'
    enable_nav_sidebar = False

    def has_permission(self, request):
        return request.user.is_active and request.user.username in PROJECT_ADMIN_ALLOWED_USERS

    def index(self, request, extra_context=None):
        app_label = FormProject._meta.app_label
        model_name = FormProject._meta.model_name
        changelist_url = reverse(f'{self.name}:{app_label}_{model_name}_changelist')
        return redirect(changelist_url)


class ProjectPanelFormProjectAdmin(FormProjectAdmin):
    actions = None
    list_display = (
        'project_code', 'registered_by', 'project_name', 'sector', 'tipo_proyecto', 'tipo_entidad',
        'impacto', 'dependencia', 'organismo', 'municipio_ayuntamiento', 'registration_date', 'estatus',
    )
    list_filter = (
        'user__username',
        'sector',
        'tipo_proyecto',
        'impacto',
        'tipo_entidad',
        'dependencia',
        'organismo',
        'municipio_ayuntamiento',
        'estatus',
        'fecha_registro',
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class ProjectPanelDocumentAdmin(DocumentAdmin):
    actions = None

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


custom_admin_site = ProjectAdminSite(name='custom_admin')
custom_admin_site.register(FormProject, ProjectPanelFormProjectAdmin)
custom_admin_site.register(Document, ProjectPanelDocumentAdmin)
