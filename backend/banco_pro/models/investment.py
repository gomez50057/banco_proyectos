from django.contrib.auth.models import User
from django.db import models

from banco_pro.models import custom_upload_to


class AnexoProyecto(models.Model):
    TIPOS_ANEXO = [
        ('estudios_factibilidad', 'Estudios de Factibilidad'),
        ('analisis_alternativas', 'Análisis de Alternativas'),
        ('validacion_normativa', 'Validación Normativa'),
        ('liberacion_derecho_via', 'Liberación de Derecho de Vía'),
        ('analisis_costo_beneficio', 'Análisis Costo-Beneficio'),
        ('expediente_tecnico_docu', 'Expediente Técnico'),
        ('proyecto_ejecutivo', 'Proyecto Ejecutivo'),
        ('manifestacion_impacto_ambiental', 'Manifestación de Impacto Ambiental'),
        ('fotografia_render_proyecto', 'Fotografía Render del Proyecto'),
        ('otros_estudios', 'Otros Estudios'),
    ]

    cedula = models.ForeignKey('CedulaRegistro', related_name='anexos_proyectos', on_delete=models.CASCADE)
    tipo_anexo = models.CharField(max_length=50, choices=TIPOS_ANEXO, default='otros_estudios')
    archivo = models.FileField(upload_to=custom_upload_to)  # Usa la función personalizada para guardar el archivo
    descripcion = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.get_tipo_anexo_display()} - {self.archivo.name}"

class CedulaRegistro(models.Model):
    # Agrega el campo para guardar el usuario que envió el formulario
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    # ID de proyecto
    projInvestment_id = models.CharField(max_length=20, unique=True, blank=True, null=True)

    # Información del responsable del proyecto
    nombre_dependencia = models.CharField(max_length=255, blank=True, null=True)
    area_adscripcion = models.CharField(max_length=255, blank=True, null=True)
    nombre_registrante = models.CharField(max_length=255, blank=True, null=True)
    apellido_paterno = models.CharField(max_length=255, blank=True, null=True)
    apellido_materno = models.CharField(max_length=255, blank=True, null=True)
    correo = models.EmailField(blank=True, null=True)
    telefono = models.CharField(max_length=10, blank=True, null=True)
    extension = models.CharField(max_length=10, blank=True, null=True)

    # Datos generales del proyecto
    fecha_registro = models.DateField(blank=True, null=True)
    ejercicio_fiscal = models.CharField(max_length=4, blank=True, null=True)
    dependencia = models.CharField(max_length=255, blank=True, null=True)
    organismo = models.CharField(max_length=255, blank=True, null=True)
    unidad_responsable = models.CharField(max_length=255, blank=True, null=True)
    unidad_presupuestal = models.CharField(max_length=255, blank=True, null=True)
    nombre_proyecto = models.CharField(max_length=250, blank=True, null=True)
    descripcion_proyecto = models.TextField(max_length=1000, blank=True, null=True)
    situacion_actual = models.TextField(max_length=1000, blank=True, null=True)
    tipo_obra = models.CharField(max_length=50, blank=True, null=True)
    calendario_ejecucion = models.CharField(max_length=50, blank=True, null=True)
    beneficio_social = models.TextField(max_length=500, blank=True, null=True)
    beneficio_economico = models.TextField(max_length=500, blank=True, null=True)
    numero_beneficiarios = models.IntegerField(blank=True, null=True)
    inversion_presupuestada = models.DecimalField(max_digits=15, decimal_places=2, blank=True, null=True)

    # Cobertura del proyecto
    cobertura = models.CharField(max_length=50, choices=[('Estatal', 'Estatal'), ('Regional', 'Regional'), ('Municipal', 'Municipal')], blank=True, null=True)
    regiones = models.JSONField(blank=True, null=True)
    municipios = models.JSONField(blank=True, null=True)

    # Alineación estratégica
    ods = models.TextField(blank=True, null=True)
    plan_estatal = models.TextField(blank=True, null=True)
    objetivo_ped = models.TextField(blank=True, null=True)
    estrategia_ped = models.TextField(blank=True, null=True)
    linea_accion_ped = models.TextField(blank=True, null=True)
    indicador_ped = models.TextField(blank=True, null=True)
    programa_sectorial = models.TextField(blank=True, null=True)
    objetivo_programa = models.TextField(blank=True, null=True)
    propuesta_campana = models.CharField(max_length=50, blank=True, null=True)
    cual_propuesta = models.TextField(blank=True, null=True)
    prioridad = models.TextField(blank=True, null=True)
    expediente_tecnico = models.CharField(max_length=50, blank=True, null=True)

    # Campos de bloqueo
    is_blocked_project = models.BooleanField(default=True)

    def __str__(self):
        return self.nombre_proyecto or "Proyecto sin nombre"
