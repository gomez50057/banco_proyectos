from django import forms
from django.contrib import admin
from django.utils.html import format_html

from banco_pro.models.infrastructure_2025 import DocumentAlt, FormProjectAlt
from .common import AdminExperienceMixin, ProjectListDisplayMixin


class ProjectDocumentAltForm(forms.ModelForm):
    class Meta:
        model = DocumentAlt
        fields = '__all__'
        labels = {
            'project': 'Proyecto',
            'document_type': 'Tipo de documento',
            'file': 'Ruta del archivo',
            'uploaded_at': 'Subido el',
        }


class DocumentAltInline(admin.TabularInline):
    model = DocumentAlt
    form = ProjectDocumentAltForm
    verbose_name = 'Documento anexado'
    verbose_name_plural = 'Documentos anexados'
    fields = ('document_type', 'file', 'file_preview', 'uploaded_at')
    readonly_fields = ('file_preview', 'uploaded_at')
    extra = 0
    show_change_link = True

    @admin.display(description='Archivo')
    def file_preview(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">Ver archivo</a>', obj.file.url)
        return '-'

@admin.register(FormProjectAlt)
class FormProjectAltAdmin(ProjectListDisplayMixin, AdminExperienceMixin, admin.ModelAdmin):
    list_display = (
        "project_code", "registered_by", "project_name", "sector",
        "tipo_proyecto", "tipo_entidad", "registration_date", "estatus",
    )
    list_display_links = ("project_code", "project_name")
    list_filter = ("sector", "tipo_proyecto", "tipo_entidad", "estatus", "fecha_registro")
    search_fields = (
        "project_id", "nombre_proyecto", "user__username",
        "dependencia", "organismo", "municipio_ayuntamiento",
    )
    list_select_related = ("user",)
    date_hierarchy = "fecha_registro"
    ordering = ("-fecha_registro", "project_id")
    inlines = [DocumentAltInline]
    readonly_fields = ("fecha_registro",)

@admin.register(DocumentAlt)
class DocumentAltAdmin(AdminExperienceMixin, admin.ModelAdmin):
    form = ProjectDocumentAltForm
    list_display = ("id", "project_reference", "document_label", "file_preview", "uploaded_at")
    list_filter = ("document_type", "uploaded_at")
    search_fields = ("project__project_id", "document_type")
    list_select_related = ("project",)
    date_hierarchy = "uploaded_at"
    ordering = ("-uploaded_at",)
    readonly_fields = ("file_preview", "uploaded_at")
    fields = ("project", "document_type", "file", "file_preview", "uploaded_at")

    @admin.display(description="Proyecto", ordering="project__project_id")
    def project_reference(self, obj):
        return obj.project.project_id

    @admin.display(description="Tipo de documento", ordering="document_type")
    def document_label(self, obj):
        return obj.get_document_type_display()

    @admin.display(description="Archivo")
    def file_preview(self, obj):
        if obj.file:
            return format_html('<a href="{}" target="_blank">Ver archivo</a>', obj.file.url)
        return "-"


