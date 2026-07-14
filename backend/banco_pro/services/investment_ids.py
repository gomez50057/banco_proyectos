from banco_pro.catalogs.investment import unidadResponsable
from banco_pro.models.investment import CedulaRegistro
from banco_pro.services.identifier_sequence import lock_identifier_scope


def generate_proj_investment_id(unidad_responsable, fecha_registro):
    # Obtener la sigla para la unidad responsable
    sigla = unidadResponsable.get(unidad_responsable, 'UNK')
    
    # Formatear la fecha de registro a 'ddmmyy'
    fecha_formateada = fecha_registro.strftime('%d%m%y')
    
    prefix = sigla + fecha_formateada
    lock_identifier_scope(f'cedula-registro:{prefix}')
    existing_ids = CedulaRegistro.objects.filter(
        projInvestment_id__startswith=prefix,
    ).values_list('projInvestment_id', flat=True)
    suffixes = [
        int(project_id[len(prefix):])
        for project_id in existing_ids
        if project_id and project_id[len(prefix):].isdigit()
    ]
    consecutive_number = str(max(suffixes, default=0) + 1).zfill(4)

    # Construir el ID final
    proj_investment_id = f"{prefix}{consecutive_number}"

    return proj_investment_id

