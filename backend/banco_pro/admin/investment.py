from django.contrib import admin

from banco_pro.models.investment import CedulaRegistro
from .common import AdminExperienceMixin


class CedulaRegistroAdmin(AdminExperienceMixin, admin.ModelAdmin):
    list_display = (
        'investment_code',
        'registered_by',
        'project_name',
        'dependencia',
        'organismo',
        'unidad_responsable',
        'registration_date',
        'fiscal_year',
    )
    list_display_links = ('investment_code', 'project_name')
    list_filter = ('user__username', 'unidad_responsable', 'dependencia', 'organismo', 'ejercicio_fiscal')
    search_fields = ('nombre_proyecto', 'projInvestment_id', 'user__username')
    list_select_related = ('user',)
    date_hierarchy = 'fecha_registro'
    ordering = ('-fecha_registro', 'projInvestment_id')

    @admin.display(description='ID de inversión', ordering='projInvestment_id')
    def investment_code(self, obj):
        return obj.projInvestment_id

    @admin.display(description='Usuario', ordering='user__username')
    def registered_by(self, obj):
        return obj.user

    @admin.display(description='Nombre del proyecto', ordering='nombre_proyecto')
    def project_name(self, obj):
        return obj.nombre_proyecto

    @admin.display(description='Fecha de registro', ordering='fecha_registro')
    def registration_date(self, obj):
        return obj.fecha_registro

    @admin.display(description='Ejercicio fiscal', ordering='ejercicio_fiscal')
    def fiscal_year(self, obj):
        return obj.ejercicio_fiscal

admin.site.register(CedulaRegistro, CedulaRegistroAdmin)


