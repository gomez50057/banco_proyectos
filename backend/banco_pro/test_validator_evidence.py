import tempfile

from django.contrib.auth.models import Group, User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from .models.projects import Document, FormProject


class ValidatorEvidenceUploadTests(TestCase):
    @staticmethod
    def create_project(owner):
        values = {}
        for field in FormProject._meta.fields:
            if field.primary_key or field.name in {'user', 'fecha_registro'} or field.has_default() or field.null:
                continue
            if field.get_internal_type() == 'JSONField':
                values[field.name] = []
            elif field.get_internal_type() in {'IntegerField', 'DecimalField', 'FloatField'}:
                values[field.name] = 0
            else:
                values[field.name] = 'dato-prueba'
        values['project_id'] = 'TEST-PROJECT-001'
        return FormProject.objects.create(user=owner, **values)

    def test_only_responsable_can_upload_validator_evidence(self):
        owner = User.objects.create_user(username='evidence-owner', password='test-password')
        project = self.create_project(owner)
        self.client.force_login(owner)

        response = self.client.post(
            f'/projects/{project.project_id}/upload-document/',
            {
                'document_type': 'evidencia_reporte_validador',
                'file': SimpleUploadedFile('reporte.pdf', b'%PDF-1.4\n%%EOF', content_type='application/pdf'),
            },
        )

        self.assertEqual(response.status_code, 403)

    def test_rejects_invalid_files_and_a_sixth_evidence(self):
        owner = User.objects.create_user(username='evidence-project-owner', password='test-password')
        manager = User.objects.create_user(username='evidence-manager', password='test-password')
        group, _ = Group.objects.get_or_create(name='responsable')
        manager.groups.add(group)
        project = self.create_project(owner)
        self.client.force_login(manager)
        url = f'/projects/{project.project_id}/upload-document/'

        invalid_response = self.client.post(url, {
            'document_type': 'evidencia_reporte_validador',
            'file': SimpleUploadedFile('reporte.txt', b'no permitido', content_type='text/plain'),
        })
        self.assertEqual(invalid_response.status_code, 400)

        with tempfile.TemporaryDirectory() as media_root, self.settings(MEDIA_ROOT=media_root):
            for index in range(5):
                Document.objects.create(
                    project=project,
                    document_type='evidencia_reporte_validador',
                    file=SimpleUploadedFile(f'evidencia-{index}.pdf', b'%PDF-1.4\n%%EOF'),
                )
            limit_response = self.client.post(url, {
                'document_type': 'evidencia_reporte_validador',
                'file': SimpleUploadedFile('sexta.pdf', b'%PDF-1.4\n%%EOF', content_type='application/pdf'),
            })

        self.assertEqual(limit_response.status_code, 400)
        self.assertIn('máximo de 5', limit_response.json()['file'][0])

    def test_only_responsable_can_delete_validator_evidence(self):
        owner = User.objects.create_user(username='evidence-delete-owner', password='test-password')
        manager = User.objects.create_user(username='evidence-delete-manager', password='test-password')
        group, _ = Group.objects.get_or_create(name='responsable')
        manager.groups.add(group)
        project = self.create_project(owner)
        document = Document.objects.create(
            project=project,
            document_type='evidencia_reporte_validador',
            file=SimpleUploadedFile('evidencia.pdf', b'%PDF-1.4\n%%EOF'),
        )
        url = f'/projects/{project.project_id}/validator-evidence/{document.id}/'

        self.client.force_login(owner)
        self.assertEqual(self.client.delete(url).status_code, 403)

        self.client.force_login(manager)
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertFalse(Document.objects.filter(id=document.id).exists())
