from django.db import migrations, models


def forward_statuses(apps, schema_editor):
    status_map = {
        'Atendido': 'Vinculado',
        'En Proceso': 'Expediente incompleto',
        'Registrado': 'Expediente incompleto',
    }
    for model_name in ('FormProject', 'FormProjectAlt'):
        model = apps.get_model('banco_pro', model_name)
        for old_status, new_status in status_map.items():
            model.objects.filter(estatus=old_status).update(estatus=new_status)


class Migration(migrations.Migration):

    dependencies = [
        ('banco_pro', '0005_alter_document_options_alter_formproject_options'),
    ]

    operations = [
        migrations.RunPython(forward_statuses, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='formproject',
            name='estatus',
            field=models.CharField(
                choices=[
                    ('Vinculado', 'Vinculado'),
                    ('Expediente incompleto', 'Expediente incompleto'),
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
                ],
                default='Expediente incompleto',
                max_length=50,
            ),
        ),
    ]
