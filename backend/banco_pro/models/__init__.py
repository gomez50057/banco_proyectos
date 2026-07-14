import os

from .shared import (
    PROJECT_IMPACT_CHOICES,
    PROJECT_STATUS_ALIASES,
    PROJECT_STATUS_CHOICES,
    PROJECT_STATUS_INCOMPLETE,
    PROJECT_STATUS_LINKED,
    PROJECT_STATUS_PAUSED,
    PROJECT_STATUS_VALUES,
    normalize_project_status,
)


# These callables remain in banco_pro.models because existing migrations
# serialize this exact import path.
def document_upload_to(instance, filename):
    project_custom_id = getattr(instance.project, 'project_id', 'unknown')
    has_docs = Document.objects.filter(project=instance.project).exists()
    base_folder = (
        f"bancoProyectos/solvencia_{project_custom_id}"
        if has_docs
        else f"bancoProyectos/{project_custom_id}"
    )
    return f"{base_folder}/{instance.document_type}/{filename}"


def document_upload_to_alt(instance, filename):
    project_custom_id = getattr(instance.project, 'project_id', 'unknown')
    document_type = getattr(instance, 'document_type', 'otros_estudios') or 'otros_estudios'
    return (
        "bancoProyectos/cpi2025/"
        f"solvencia_{project_custom_id}/{document_type}/{filename}"
    )


def custom_upload_to(instance, filename):
    project_id = instance.cedula.projInvestment_id
    attachment_type = instance.get_tipo_anexo_display()
    return os.path.join(
        'Documents',
        'investmentform2025',
        project_id,
        attachment_type,
        filename,
    )


from .accounts import UserProfile
from .projects import Document, FormProject
from .infrastructure_2025 import DocumentAlt, FormProjectAlt
from .investment import AnexoProyecto, CedulaRegistro


__all__ = [
    'AnexoProyecto',
    'CedulaRegistro',
    'Document',
    'DocumentAlt',
    'FormProject',
    'FormProjectAlt',
    'PROJECT_IMPACT_CHOICES',
    'PROJECT_STATUS_ALIASES',
    'PROJECT_STATUS_CHOICES',
    'PROJECT_STATUS_INCOMPLETE',
    'PROJECT_STATUS_LINKED',
    'PROJECT_STATUS_PAUSED',
    'PROJECT_STATUS_VALUES',
    'UserProfile',
    'custom_upload_to',
    'document_upload_to',
    'document_upload_to_alt',
    'normalize_project_status',
]
