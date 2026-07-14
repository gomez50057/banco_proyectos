from datetime import date

from django.contrib.auth import get_user_model
from django.db import models

from formulario.catalogs.irrigation import distritos, modulos
from formulario.models import (
    comprobante_domicilio_pdf_path,
    constancia_pdf_path,
    identificacion_pdf_path,
    legal_propiedad_pdf_path,
    vale_riego_reciente_pdf_path,
)


User = get_user_model()


class NivelacionTierra(models.Model):
    # Datos generales del solicitante
    nombre = models.CharField(max_length=100)
    apellido_paterno = models.CharField(max_length=100)
    apellido_materno = models.CharField(max_length=100)
    curp = models.CharField(max_length=18)
    cuenta_conagua = models.CharField(max_length=100)
    domicilio = models.TextField()
    identificacion = models.CharField(max_length=100)
    telefono = models.CharField(max_length=15)

    # Datos de la parcela
    municipio = models.CharField(max_length=100)
    localidad = models.CharField(max_length=100)
    distrito_riego = models.CharField(max_length=100)
    modulo_riego = models.CharField(max_length=100)

    superficie_parcela = models.FloatField()
    tiempo_promedio_riego = models.FloatField()
    latitud = models.FloatField()
    longitud = models.FloatField()
    grado_pendiente = models.CharField(max_length=100)
    pedregosidad = models.CharField(max_length=100)
    profundidad_suelo = models.CharField(max_length=100)
    tamano_canaleta_ancho = models.FloatField()
    tamano_canaleta_alto = models.FloatField()
    tipo_revestimiento = models.CharField(max_length=100)
    gasto_canales = models.CharField(max_length=100)
    distancia_canaleta = models.FloatField()
    tipo_seccion = models.CharField(max_length=100)

    ha_nivelado = models.CharField(max_length=10)
    anio_nivelacion = models.CharField(max_length=10, blank=True, null=True)
    problemas_drenaje = models.CharField(max_length=10)
    cultivos_dominantes = models.CharField(max_length=100)
    cultivo_actual = models.CharField(max_length=100)
    perene_roturacion = models.CharField(max_length=100, blank=True, null=True)
    fecha_libre_parcela = models.CharField(max_length=100, blank=True, null=True)

    acreditacion_propiedad = models.CharField(max_length=10)
    documento_presentado = models.CharField(max_length=100)
    legal_propiedad_pdf = models.FileField(upload_to=legal_propiedad_pdf_path, max_length=255, blank=True, null=True)
    curso_sader = models.CharField(max_length=10)
    # cuando_toma_sader = models.CharField(max_length=100, blank=True, null=True)
    constancia_pdf = models.FileField(upload_to=constancia_pdf_path, max_length=255, blank=True, null=True)
    identificacion_pdf = models.FileField(upload_to=identificacion_pdf_path, max_length=255, blank=True, null=True)
    comprobante_domicilio_pdf = models.FileField(upload_to=comprobante_domicilio_pdf_path, max_length=255, blank=True, null=True)
    vale_riego_reciente_pdf = models.FileField(upload_to=vale_riego_reciente_pdf_path, max_length=255, blank=True, null=True)
    
    resolucion = models.CharField(max_length=50, choices=[
        ('Registrada', 'Registrada'),
        ('Positiva', 'Positiva'),
        ('Negativa', 'Negativa'),
        ('Devolver', 'Devolver')
    ], default='Registrada')

    observaciones = models.CharField(max_length=250, verbose_name="Observaciones", help_text="Máximo 250 caracteres", blank=True)
    firma_digital = models.TextField()

    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="nivelaciones_creadas",
        help_text="Usuario que creó este formulario"
    )

    # Metadatos
    fecha = models.DateField(default=date.today)
    folio = models.CharField(max_length=100, unique=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.folio:
            super().save(*args, **kwargs)
            distrito = distritos.get(self.distrito_riego, '000')
            modulo = modulos.get(self.modulo_riego, '000')
            self.folio = f'SPNT-{distrito}-{modulo}-{self.id}'
            super().save(update_fields=["folio"])
        else:
            super().save(*args, **kwargs)

        if hasattr(self, 'archivo'):
            if self.archivo.resolucion != self.resolucion:
                self.archivo.resolucion = self.resolucion
                self.archivo.save(update_fields=['resolucion'])

    def __str__(self):
        return self.folio

class ArchivoPDF(models.Model):
    nivelacion = models.OneToOneField(
        'NivelacionTierra',
        on_delete=models.CASCADE,
        related_name='archivo',
    )
    area_atencion_prioritaria = models.CharField(max_length=10, blank=True, null=True)
    convenio_colaboracion_pnh = models.CharField(max_length=10, blank=True, null=True)
    pendiente_promedio = models.CharField(max_length=50, blank=True, null=True)
    volumen_agua_anual = models.FloatField(blank=True, null=True)
    profundidad_suelo_pedregosidad = models.CharField(max_length=50, blank=True, null=True)
    nivel_pedregosidad = models.CharField(max_length=50, blank=True, null=True)
    acreditacion_propiedad = models.CharField(max_length=50, blank=True, null=True)
    constancia_curso = models.CharField(max_length=10, blank=True, null=True)
    tipo_suelo = models.CharField(max_length=100, blank=True, null=True)
    # nombre_revisor = models.CharField(max_length=100, blank=True, null=True)
    porcentaje = models.DecimalField( max_digits=5, decimal_places=2, blank=True, null=True)
    resolucion = models.CharField(max_length=50, choices=[
        ('Registrada', 'Registrada'),
        ('Positiva', 'Positiva'),
        ('Negativa', 'Negativa'),
        ('Devolver', 'Devolver')
    ], default='Registrada')
    # firma_digital = models.TextField(blank=True, null=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Sincronizar con NivelacionTierra
        if self.nivelacion.resolucion != self.resolucion:
            self.nivelacion.resolucion = self.resolucion
            self.nivelacion.save(update_fields=['resolucion'])


    def __str__(self):
        return f"Validación de {self.nivelacion.folio}"
