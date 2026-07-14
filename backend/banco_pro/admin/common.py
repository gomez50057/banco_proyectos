from django import forms
from django.contrib import admin
from django.utils.html import format_html

from banco_pro.models import Document, FormProject, UserProfile


DEFAULT_ADMIN_DENIED_USERS = [
    'fer.proyectos',
    'armando.proyectos',
    'godo.proyectos',
    'Thanos.proyectos',
    'Mau_astarotte',
    'brenda_proyectos',
]

admin.site.site_header = 'Administración Banco de Proyectos'
admin.site.site_title = 'Banco de Proyectos'
admin.site.index_title = 'Panel de administración'


def default_admin_has_permission(self, request):
    return (
        request.user.is_active
        and request.user.is_staff
        and request.user.username not in DEFAULT_ADMIN_DENIED_USERS
    )


admin.site.has_permission = default_admin_has_permission.__get__(admin.site, admin.site.__class__)

try:
    admin.site.unregister(FormProject)
except admin.sites.NotRegistered:
    pass

class AdminExperienceMixin:
    empty_value_display = 'Sin información'
    list_per_page = 25
    save_on_top = True


class ProjectListDisplayMixin:
    @admin.display(description='ID del proyecto', ordering='project_id')
    def project_code(self, obj):
        return obj.project_id

    @admin.display(description='Usuario', ordering='user__username')
    def registered_by(self, obj):
        return obj.user

    @admin.display(description='Nombre del proyecto', ordering='nombre_proyecto')
    def project_name(self, obj):
        return obj.nombre_proyecto

    @admin.display(description='Fecha de registro', ordering='fecha_registro')
    def registration_date(self, obj):
        return obj.fecha_registro


class ProjectDocumentForm(forms.ModelForm):
    class Meta:
        model = Document
        fields = '__all__'
        labels = {
            'project': 'Proyecto',
            'document_type': 'Tipo de documento',
            'file': 'Ruta del archivo',
            'uploaded_at': 'Subido el',
        }


PROJECT_FORM_LABELS = {
    'project_id': 'ID del proyecto',
    'user': 'Usuario',
    'nombre_proyecto': 'Nombre del proyecto',
    'fecha_registro': 'Fecha de registro',
    'isBlocked_project': 'Liberar formulario',
}

PROJECT_HIGHLIGHT_FIELDS = {
    'project_id',
    'user',
    'nombre_proyecto',
    'sector',
    'tipo_proyecto',
    'impacto',
    'tipo_entidad',
    'dependencia',
    'organismo',
    'municipio_ayuntamiento',
    'fecha_registro',
}

HIDALGO_REGIONS = {
    'Región I: Tula': [
        '076 Tula de Allende', '064 Tepetitlán', '067 Tezontepec de Aldama', '070 Tlahuelilpan',
        '065 Tetepango', '005 Ajacuba', '010 Atitalaquia', '074 Tlaxcoapan',
        '013 Atotonilco de Tula', '063 Tepeji del Río de Ocampo',
    ],
    'Región II: Tulancingo': [
        '077 Tulancingo de Bravo', '004 Agua Blanca de Iturbide', '060 Tenango de Doria',
        '035 Metepec', '001 Acatlán', '002 Acaxochitlán',
        '056 Santiago Tulantepec de Lugo Guerrero', '016 Cuautepec de Hinojosa',
        '057 Singuilucan', '053 San Bartolo Tutotepec', '027 Huehuetla',
    ],
    'Región III: Pachuca': [
        '048 Pachuca de Soto', '052 San Agustín Tlaxiaca', '082 Zapotlán de Juárez',
    ],
    'Región IV: Huejutla': [
        '028 Huejutla de Reyes', '046 San Felipe Orizatlán', '032 Jaltocán', '073 Tlanchinol',
        '026 Huazalingo', '011 Atlapexco', '025 Huautla', '034 Lolotla', '014 Calnali',
        '080 Yahualica', '078 Xochiatipan',
    ],
    'Región V: Mineral de la Reforma': [
        '051 Mineral de la Reforma', '024 Huasca de Ocampo', '045 Omitlán de Juárez',
        '039 Mineral del Monte', '022 Epazoyucan', '038 Mineral del Chico',
    ],
    'Región VI: Tizayuca': [
        '069 Tizayuca', '075 Tolcayuca', '066 Villa de Tezontepec', '083 Zempoala',
    ],
    'Región VII: Actopan': [
        '003 Actopan', '055 Santiago de Anaya', '050 Progreso de Obregón', '054 San Salvador',
        '023 Francisco I. Madero', '009 El Arenal', '041 Mixquiahuala de Juárez',
    ],
    'Región VIII: Ixmiquilpan': [
        '030 Ixmiquilpan', '006 Alfajayucan', '084 Zimapán', '043 Nicolás Flores',
        '015 Cardonal', '058 Tasquillo', '019 Chilcuautla',
    ],
    'Región IX: Zacualtipán': [
        '081 Zacualtipán de Ángeles', '062 Tepehuacán de Guerrero', '071 Tlahuiltepa',
        '042 Molango de Escamilla', '033 Juárez Hidalgo', '079 Xochicoatlán',
        '020 Eloxochitlán', '037 Metztitlán', '012 Atotonilco el Grande',
        '036 San Agustín Metzquititlán', '068 Tianguistengo',
    ],
    'Región X: Apan': [
        '008 Apan', '072 Tlanalapa', '061 Tepeapulco', '007 Almoloya', '021 Emiliano Zapata',
    ],
    'Región XI: Huichapan': [
        '029 Huichapan', '059 Tecozautla', '044 Nopala de Villagrán', '017 Chapantongo',
    ],
    'Región XII: Jacala': [
        '031 Jacala de Ledezma', '047 Pacula', '040 La Misión', '018 Chapulhuacán',
        '049 Pisaflores',
    ],
}

MUNICIPALITY_REGION = {
    municipality: region
    for region, municipalities in HIDALGO_REGIONS.items()
    for municipality in municipalities
}
MUNICIPALITY_CHOICES = [('', '---------')] + [
    (municipality, municipality)
    for municipality in sorted(MUNICIPALITY_REGION)
]


class UserProfileForm(forms.ModelForm):
    municipality = forms.ChoiceField(label='Municipio', choices=MUNICIPALITY_CHOICES)
    region = forms.CharField(label='Región', required=False, disabled=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        municipality = self.data.get('municipality') if self.is_bound else self.instance.municipality
        self.fields['region'].initial = MUNICIPALITY_REGION.get(municipality, '')

    class Meta:
        model = UserProfile
        fields = '__all__'
        labels = {
            'user': 'Usuario',
            'display_name': 'Nombre visible',
            'municipality': 'Municipio',
            'region': 'Región',
        }

    def clean(self):
        cleaned_data = super().clean()
        municipality = cleaned_data.get('municipality')
        cleaned_data['region'] = MUNICIPALITY_REGION.get(municipality, '')
        return cleaned_data

    def save(self, commit=True):
        instance = super().save(commit=False)
        instance.region = MUNICIPALITY_REGION.get(instance.municipality, '')
        if commit:
            instance.save()
            self.save_m2m()
        return instance
