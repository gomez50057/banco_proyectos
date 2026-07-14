from django.contrib import admin
from django.utils.html import format_html

from banco_pro.models.projects import Document, FormProject
from .common import (
    AdminExperienceMixin,
    PROJECT_FORM_LABELS,
    PROJECT_HIGHLIGHT_FIELDS,
    ProjectDocumentForm,
    ProjectListDisplayMixin,
)


class DocumentInline(admin.TabularInline):
    model = Document
    form = ProjectDocumentForm
    verbose_name = 'Documento anexado'
    verbose_name_plural = 'Documentos anexados'

    extra = 0
    fields = ('document_type', 'file', 'file_preview', 'uploaded_at')
    readonly_fields = ('file_preview', 'uploaded_at')
    show_change_link = True

    @admin.display(description='Archivo')
    def file_preview(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">Ver archivo</a>', obj.file.url)
        return '-'


class FormProjectAdmin(ProjectListDisplayMixin, AdminExperienceMixin, admin.ModelAdmin):
    inlines = [DocumentInline]
    list_display = (
        'project_code', 'registered_by', 'project_name', 'sector', 'tipo_proyecto', 'tipo_entidad',
        'impacto', 'dependencia', 'organismo', 'municipio_ayuntamiento', 'registration_date', 'estatus',
    )
    list_display_links = ('project_code', 'project_name')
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
    search_fields = ('nombre_proyecto', 'project_id', 'user__username')
    list_select_related = ('user',)
    date_hierarchy = 'fecha_registro'
    ordering = ('-fecha_registro', 'project_id')
    readonly_fields = ('fecha_registro',)

    def get_fields(self, request, obj=None):
        base_fields = []
        for field in self.model._meta.get_fields():
            if not getattr(field, 'column', None):
                continue
            if field.primary_key or not field.editable:
                continue
            if field.name.startswith('observacion_') or field.name.startswith('isBlocked_'):
                continue
            base_fields.append(field.name)

        fields = []
        all_field_names = [field.name for field in self.model._meta.get_fields()]
        for name in base_fields:
            lock_field = f'isBlocked_{name}'
            if lock_field in all_field_names:
                fields.append((name, lock_field))
            else:
                fields.append(name)

        if 'isBlocked_project' in all_field_names:
            fields.append('isBlocked_project')

        fields.append('fecha_registro')
        return fields

    def formfield_for_dbfield(self, db_field, **kwargs):
        formfield = super().formfield_for_dbfield(db_field, **kwargs)
        if db_field.name in PROJECT_FORM_LABELS:
            formfield.label = PROJECT_FORM_LABELS[db_field.name]
        if db_field.name.startswith('isBlocked_') and db_field.name != 'isBlocked_project':
            formfield.label = ''
        if db_field.name in PROJECT_HIGHLIGHT_FIELDS:
            formfield.widget.attrs.update({'class': 'field-name'})
        return formfield

admin.site.register(FormProject, FormProjectAdmin)

@admin.register(Document)
class DocumentAdmin(AdminExperienceMixin, admin.ModelAdmin):
    form = ProjectDocumentForm
    list_display = ('project_reference', 'document_label', 'file_preview', 'uploaded_at')
    list_filter = ('document_type', 'uploaded_at')
    search_fields = ('project__project_id', 'document_type')
    list_select_related = ('project',)
    date_hierarchy = 'uploaded_at'
    ordering = ('-uploaded_at',)
    readonly_fields = ('file_preview', 'uploaded_at')
    fields = ('project', 'document_type', 'file', 'file_preview', 'uploaded_at')

    @admin.display(description='Proyecto', ordering='project__project_id')
    def project_reference(self, obj):
        return obj.project.project_id

    @admin.display(description='Tipo de documento', ordering='document_type')
    def document_label(self, obj):
        return obj.get_document_type_display()

    @admin.display(description='Archivo')
    def file_preview(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">Ver archivo</a>', obj.file.url)
        return '-'

