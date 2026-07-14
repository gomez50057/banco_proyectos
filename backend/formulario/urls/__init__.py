from django.urls import include, path
from rest_framework.routers import DefaultRouter

from formulario.views import (
    ArchivoPDFViewSet,
    NivelacionTierraUserViewSet,
    NivelacionTierraViewSet,
    csrf_token_view,
)


router = DefaultRouter()
router.register('formularios', NivelacionTierraViewSet)
router.register('archivos', ArchivoPDFViewSet)
router.register('nivelaciones', NivelacionTierraUserViewSet, basename='nivelaciones')

urlpatterns = [
    path('', include(router.urls)),
    path('csrf/', csrf_token_view, name='csrf'),
]

