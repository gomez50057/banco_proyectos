from django.contrib import admin

from banco_pro.models.accounts import UserProfile
from .common import AdminExperienceMixin, UserProfileForm


@admin.register(UserProfile)
class UserProfileAdmin(AdminExperienceMixin, admin.ModelAdmin):
    form = UserProfileForm
    list_display = ('user_account', 'visible_name', 'django_groups', 'municipality_name', 'region_name')
    list_display_links = ('user_account', 'visible_name')
    list_filter = (('user__groups', admin.RelatedOnlyFieldListFilter), 'region', 'municipality')
    search_fields = ('user__username', 'user__groups__name', 'display_name', 'municipality', 'region')
    list_select_related = ('user',)
    autocomplete_fields = ['user']
    ordering = ('user__username',)
    fieldsets = (
        ('Usuario', {
            'fields': ('user', 'display_name'),
            'description': 'Los permisos y grupos se administran desde el usuario de Django.'
        }),
        ('Ámbito Territorial', {
            'fields': ('municipality', 'region'),
            'description': 'Asigna el municipio y región que corresponden al usuario según el catálogo territorial'
        }),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).select_related('user').prefetch_related('user__groups')

    @admin.display(description='Usuario', ordering='user__username')
    def user_account(self, obj):
        return obj.user

    @admin.display(description='Nombre visible', ordering='display_name')
    def visible_name(self, obj):
        return obj.display_name or '-'

    @admin.display(description='Grupos Django')
    def django_groups(self, obj):
        return ', '.join(obj.user.groups.values_list('name', flat=True)) or '-'

    @admin.display(description='Municipio', ordering='municipality')
    def municipality_name(self, obj):
        return obj.municipality or '-'

    @admin.display(description='Región', ordering='region')
    def region_name(self, obj):
        return obj.region or '-'


