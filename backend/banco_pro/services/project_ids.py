from banco_pro.catalogs.projects import sector_codes, siglas
from banco_pro.services.identifier_sequence import lock_identifier_scope


def build_project_id(model, entity_type, entity_name, sector, current_year):
    entity_sigla = siglas.get(entity_type, {}).get(entity_name, 'UNK')
    sector_code = sector_codes.get(sector, 'XX')
    if hasattr(model, '_meta'):
        lock_identifier_scope(f'{model._meta.label_lower}:{current_year}')
    marker = str(current_year)
    existing_ids = model.objects.filter(fecha_registro__year=current_year).values_list('project_id', flat=True)
    suffixes = []
    for project_id in existing_ids:
        suffix = (project_id or '').rpartition(marker)[2]
        if suffix.isdigit():
            suffixes.append(int(suffix))
    consecutive = max(suffixes, default=0) + 1
    return f"{entity_sigla}{sector_code}{current_year}{consecutive:03d}"
