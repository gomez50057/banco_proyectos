from .catalogs import sector_codes, siglas, unidadPresupuestal, unidadResponsable


def generate_proj_investment_id(unidad_responsable, fecha_registro):
    from .services.investment_ids import generate_proj_investment_id as generate

    return generate(unidad_responsable, fecha_registro)


__all__ = [
    'generate_proj_investment_id',
    'sector_codes',
    'siglas',
    'unidadPresupuestal',
    'unidadResponsable',
]
