from django.urls import path

from banco_pro.views.accounts import (
    BulkCreateUsers,
    current_user,
    inicio_sesion,
    logout_view,
    refresh_csrf_token,
)


urlpatterns = [
    path('bulk-create-users/', BulkCreateUsers.as_view(), name='bulk-create-users'),
    path('inicio-sesion/', inicio_sesion, name='inicio_sesion'),
    path('api/current_user/', current_user, name='current_user'),
    path('api/logout/', logout_view, name='logout'),
    path('api/csrf-token/', refresh_csrf_token, name='refresh_csrf_token'),
]

