from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('banco_pro', '0007_remove_redundant_cedula_anexos'),
    ]

    operations = [
        migrations.AlterField(
            model_name='formproject',
            name='estatus',
            field=models.CharField(
                choices=[
                    ('Vinculado', 'Vinculado'),
                    ('Expediente incompleto', 'Expediente incompleto'),
                    ('Pausado', 'Pausado'),
                ],
                default='Expediente incompleto',
                max_length=50,
            ),
        ),
        migrations.AlterField(
            model_name='formprojectalt',
            name='estatus',
            field=models.CharField(
                choices=[
                    ('Vinculado', 'Vinculado'),
                    ('Expediente incompleto', 'Expediente incompleto'),
                    ('Pausado', 'Pausado'),
                ],
                default='Expediente incompleto',
                max_length=50,
            ),
        ),
    ]
