from rest_framework import serializers

from formulario.models import ArchivoPDF, NivelacionTierra


class NivelacionTierraSerializer(serializers.ModelSerializer):
    created_by = serializers.ReadOnlyField(source='created_by.username')
    resolucion = serializers.ReadOnlyField()

    class Meta:
        model = NivelacionTierra
        fields = '__all__'


class ArchivoPDFSerializer(serializers.ModelSerializer):
    nivelacion = serializers.CharField()

    class Meta:
        model = ArchivoPDF
        fields = '__all__'

    def to_internal_value(self, data):
        internal_data = super().to_internal_value(data)
        folio = data.get('nivelacion')
        try:
            internal_data['nivelacion'] = NivelacionTierra.objects.get(folio=folio)
        except NivelacionTierra.DoesNotExist as error:
            raise serializers.ValidationError({
                'nivelacion': f'No se encontró una Nivelación con folio "{folio}".',
            }) from error
        return internal_data

