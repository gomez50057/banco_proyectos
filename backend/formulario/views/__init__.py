from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from formulario.models import ArchivoPDF, NivelacionTierra
from formulario.serializers import ArchivoPDFSerializer, NivelacionTierraSerializer


class NivelacionTierraViewSet(viewsets.ModelViewSet):
    queryset = NivelacionTierra.objects.all()
    serializer_class = NivelacionTierraSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'folio'
    lookup_value_regex = '[^/]+'

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ArchivoPDFViewSet(viewsets.ModelViewSet):
    queryset = ArchivoPDF.objects.all()
    serializer_class = ArchivoPDFSerializer
    permission_classes = [IsAuthenticated]


class NivelacionTierraUserViewSet(viewsets.ModelViewSet):
    serializer_class = NivelacionTierraSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return NivelacionTierra.objects.filter(created_by=self.request.user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


@ensure_csrf_cookie
def csrf_token_view(request):
    return JsonResponse({'detail': 'CSRF cookie set'})

