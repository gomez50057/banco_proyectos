from django.contrib.auth.models import User
from rest_framework import serializers

from banco_pro.models.projects import Document, FormProject
from .accounts import UserRelatedField
from banco_pro.models.shared import PROJECT_STATUS_VALUES, normalize_project_status


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ['id', 'project', 'document_type', 'file', 'uploaded_at']
        read_only_fields = ['id', 'project', 'uploaded_at']

class ProjectStatusSerializerMixin:
    def validate_estatus(self, value):
        value = normalize_project_status(value)
        if value not in PROJECT_STATUS_VALUES:
            raise serializers.ValidationError('Estatus inválido.')
        return value

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if 'estatus' in data:
            data['estatus'] = normalize_project_status(data['estatus'])
        return data

    def serialize_documents(self, obj, serializer_class, *document_types):
        if not hasattr(obj, '_documents_by_type'):
            obj._documents_by_type = {}
            for document in obj.documents.all():
                obj._documents_by_type.setdefault(document.document_type, []).append(document)
        documents = [
            document
            for document_type in document_types
            for document in obj._documents_by_type.get(document_type, [])
        ]
        return serializer_class(documents, many=True, context=self.context).data

class FormProjectSerializer(ProjectStatusSerializerMixin, serializers.ModelSerializer):
    estatus = serializers.CharField(required=False)
    expediente_tecnico = serializers.SerializerMethodField()
    estudios_factibilidad = serializers.SerializerMethodField()
    analisis_alternativas = serializers.SerializerMethodField()
    validacion_normativa = serializers.SerializerMethodField()
    liberacion_derecho_via = serializers.SerializerMethodField()
    analisis_costo_beneficio = serializers.SerializerMethodField()
    proyecto_ejecutivo = serializers.SerializerMethodField()
    manifestacion_impacto_ambiental = serializers.SerializerMethodField()
    render = serializers.SerializerMethodField()
    fotografia_render_proyecto = serializers.SerializerMethodField()
    otros_estudios = serializers.SerializerMethodField()
    evidencia_reporte_validador = serializers.SerializerMethodField()
    
    user = UserRelatedField(queryset=User.objects.all())

    class Meta:
        model = FormProject
        # Se incluyen todos los campos del proyecto (excepto los que se removieron)
        fields = '__all__'
    
    def get_expediente_tecnico(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'expediente_tecnico')

    def get_estudios_factibilidad(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'estudios_factibilidad')

    def get_analisis_alternativas(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'analisis_alternativas')

    def get_validacion_normativa(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'validacion_normativa')

    def get_liberacion_derecho_via(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'liberacion_derecho_via')

    def get_analisis_costo_beneficio(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'analisis_costo_beneficio')

    def get_proyecto_ejecutivo(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'proyecto_ejecutivo')

    def get_manifestacion_impacto_ambiental(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'manifestacion_impacto_ambiental')

    def get_render(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'render', 'fotografia_render_proyecto')

    def get_fotografia_render_proyecto(self, obj):
        return self.get_render(obj)

    def get_otros_estudios(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'otros_estudios')

    def get_evidencia_reporte_validador(self, obj):
        return self.serialize_documents(obj, DocumentSerializer, 'evidencia_reporte_validador')

class BulkCreateProjectSerializer(ProjectStatusSerializerMixin, serializers.ModelSerializer):
    estatus = serializers.CharField(required=False)
    user = UserRelatedField(queryset=User.objects.all())

    class Meta:
        model = FormProject
        fields = '__all__'
        extra_kwargs = {
            'latitud': {'required': False, 'allow_null': True},
            'longitud': {'required': False, 'allow_null': True},
        }
