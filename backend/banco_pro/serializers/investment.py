from rest_framework import serializers

from banco_pro.models.investment import AnexoProyecto, CedulaRegistro


class AnexoProyectoSerializer(serializers.ModelSerializer):
    # Si quieres incluir campos adicionales de la cédula asociada
    projInvestment_id = serializers.CharField(source='cedula.projInvestment_id', read_only=True)
    
    class Meta:
        model = AnexoProyecto
        # fields = ['projInvestment_id', 'tipo_anexo', 'archivo', 'descripcion']
        fields = '__all__'

class CedulaRegistroSerializer(serializers.ModelSerializer):
    anexos = AnexoProyectoSerializer(source='anexos_proyectos', many=True, read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)  # Añade el username del usuario

    class Meta:
        model = CedulaRegistro
        fields = '__all__'
        read_only_fields = ['user', 'projInvestment_id', 'is_blocked_project']
