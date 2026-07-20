from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('banco_pro', '0009_formproject_impacto_formproject_isblocked_impacto_and_more'),
    ]

    operations = [
        migrations.AlterField(
            model_name='document',
            name='document_type',
            field=models.CharField(
                choices=[
                    ('estudios_factibilidad', 'Estudios de Factibilidad'),
                    ('analisis_alternativas', 'Análisis de Alternativas'),
                    ('validacion_normativa', 'Validación Normativa'),
                    ('liberacion_derecho_via', 'Liberación Derecho Vía'),
                    ('analisis_costo_beneficio', 'Análisis Costo Beneficio'),
                    ('proyecto_ejecutivo', 'Proyecto Ejecutivo'),
                    ('manifestacion_impacto_ambiental', 'Manifestación Impacto Ambiental'),
                    ('render', 'Render'),
                    ('otros_estudios', 'Otros Estudios'),
                    ('evidencia_reporte_validador', 'Evidencia del Reporte de Validador Compartido'),
                ],
                max_length=65,
            ),
        ),
    ]
