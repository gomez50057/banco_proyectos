from django.contrib.auth.models import User
from rest_framework import serializers

from banco_pro.models.infrastructure_2025 import DocumentAlt, FormProjectAlt
from .accounts import UserRelatedField
from .projects import ProjectStatusSerializerMixin


class DocumentAltSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentAlt
        fields = ['id', 'project', 'document_type', 'file', 'uploaded_at']
        read_only_fields = ['id', 'project', 'uploaded_at']

class FormProjectAltSerializer(ProjectStatusSerializerMixin, serializers.ModelSerializer):
    estatus = serializers.CharField(required=False)
    # ====== Grupos de documentos (mismos nombres que en FormProjectSerializer) ======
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

    # Mantén el mismo comportamiento para user
    user = UserRelatedField(queryset=User.objects.all())

    class Meta:
        model = FormProjectAlt
        fields = '__all__'

    # ====== Métodos de agrupación (idénticos, pero con DocumentAltSerializer) ======
    def get_expediente_tecnico(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'expediente_tecnico')

    def get_estudios_factibilidad(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'estudios_factibilidad')

    def get_analisis_alternativas(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'analisis_alternativas')

    def get_validacion_normativa(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'validacion_normativa')

    def get_liberacion_derecho_via(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'liberacion_derecho_via')

    def get_analisis_costo_beneficio(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'analisis_costo_beneficio')

    def get_proyecto_ejecutivo(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'proyecto_ejecutivo')

    def get_manifestacion_impacto_ambiental(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'manifestacion_impacto_ambiental')

    def get_render(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'render', 'fotografia_render_proyecto')

    def get_fotografia_render_proyecto(self, obj):
        return self.get_render(obj)

    def get_otros_estudios(self, obj):
        return self.serialize_documents(obj, DocumentAltSerializer, 'otros_estudios')



# Serializers para cedulas y anexos
