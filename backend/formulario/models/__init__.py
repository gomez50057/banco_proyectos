import os


def legal_propiedad_pdf_path(instance, filename):
    folio = instance.folio or 'temp'
    return os.path.join('nivelación de tierra', folio, 'archivos_pdfs', filename)


def constancia_pdf_path(instance, filename):
    folio = instance.folio or 'temp'
    return os.path.join('nivelación de tierra', folio, 'constancia_pdf', filename)


def identificacion_pdf_path(instance, filename):
    folio = instance.folio or 'temp'
    return os.path.join('nivelación de tierra', folio, 'identificacion_pdf', filename)


def comprobante_domicilio_pdf_path(instance, filename):
    folio = instance.folio or 'temp'
    return os.path.join('nivelación de tierra', folio, 'comprobante_domicilio_pdf', filename)


def vale_riego_reciente_pdf_path(instance, filename):
    folio = instance.folio or 'temp'
    return os.path.join('nivelación de tierra', folio, 'vale_riego_reciente_pdf', filename)


from .nivelacion import ArchivoPDF, NivelacionTierra


__all__ = [
    'ArchivoPDF',
    'NivelacionTierra',
    'comprobante_domicilio_pdf_path',
    'constancia_pdf_path',
    'identificacion_pdf_path',
    'legal_propiedad_pdf_path',
    'vale_riego_reciente_pdf_path',
]

