from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path, re_path
from django.views.generic import TemplateView

from banco_pro.admin_custom import custom_admin_site
from banco_pro.views.projects import ReactAppView


urlpatterns = [
    path('admin/', admin.site.urls),
    path('', TemplateView.as_view(template_name='index.html')),
    path('admin-proyectos/', custom_admin_site.urls),

    path('', include('banco_pro.urls.accounts')),
    path('', include('banco_pro.urls.projects')),
    path('', include('banco_pro.urls.infrastructure_2025')),
    path('', include('banco_pro.urls.investment')),
    path('api/', include('formulario.urls')),

    re_path(
        r'^(?!admin|static|media|Documents).*$',
        ReactAppView.as_view(),
        name='react-app',
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
