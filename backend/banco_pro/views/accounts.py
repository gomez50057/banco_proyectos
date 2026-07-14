import json
import logging

from django.contrib import messages
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import Group, User
from django.contrib.sessions.models import Session
from django.db import transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import redirect
from django.views import View
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie

from banco_pro.models.accounts import UserProfile
from banco_pro.services.permissions import is_project_manager


logger = logging.getLogger(__name__)


def _get_user_profile(user):
    try:
        return user.profile
    except UserProfile.DoesNotExist:
        return None


def _build_auth_user_payload(user):
    profile = _get_user_profile(user)
    django_groups = list(user.groups.values_list('name', flat=True))

    display_name = (getattr(profile, 'display_name', '') or '').strip()
    municipality = (getattr(profile, 'municipality', '') or '').strip()

    return {
        'status': 'ok',
        'username': user.username,
        'display_name': display_name or user.get_full_name() or user.username,
        'email': user.email,
        'is_staff': user.is_staff,
        'groups': django_groups,
        'territory_scope': {
            'municipality': municipality,
            'regions': [],
        },
    }


@csrf_exempt
def inicio_sesion(request):
    """
    Vista para el inicio de sesión del usuario.
    
    Método POST:
      - Recibe un JSON con 'username' y 'password'.
      - Autentica al usuario y, de ser exitoso, inicia la sesión.
      - Retorna el nombre del grupo del usuario (o 'sin grupo' si no pertenece a ninguno).
    
    Otros métodos:
      - Retorna error indicando que el método no está permitido.
    """
    if request.method == 'POST':
        data = json.loads(request.body)
        username = data.get('username')
        password = data.get('password')
        user = authenticate(request, username=username, password=password)
        
        if user is not None:
            login(request, user)
            return JsonResponse(_build_auth_user_payload(user))
        else:
            return JsonResponse({'status': 'error', 'message': 'Credenciales inválidas'}, status=400)
    else:
        return JsonResponse({'status': 'error', 'message': 'Método no permitido'}, status=405)


class BulkCreateUsers(View):
    """
    Vista para la creación masiva de usuarios.
    
    Método POST:
      - Recibe una lista de objetos JSON con los datos de los usuarios.
      - Valida que se incluyan 'username', 'password' y 'tipo_cuenta'.
      - Crea el usuario y lo añade al grupo correspondiente.
      - Retorna un listado de los nombres de usuarios creados.
    """
    @transaction.atomic
    def post(self, request):
        if not is_project_manager(request.user):
            return JsonResponse({'error': 'No autorizado'}, status=403)

        try:
            # Lee el cuerpo de la solicitud y lo convierte en objeto JSON
            data = json.loads(request.body)
            
            # Verifica que data sea una lista de usuarios
            if not isinstance(data, list):
                return JsonResponse({"error": "Se esperaba una lista de objetos"}, status=400)
            
            created_users = []
            for user_data in data:
                username = user_data.get('username')
                password = user_data.get('password')
                tipo_cuenta = user_data.get('tipo_cuenta')

                if not username or not password or not tipo_cuenta:
                    return JsonResponse({"error": "Faltan datos requeridos: 'username', 'password', o 'tipo_cuenta'"}, status=400)

                # Crear el usuario
                user = User.objects.create_user(username=username, password=password)

                # Añadir el usuario al grupo correspondiente
                group, created = Group.objects.get_or_create(name=tipo_cuenta)
                user.groups.add(group)
                user.save()

                created_users.append(user.username)

            return JsonResponse({"message": "Usuarios creados con éxito", "users": created_users}, status=201)

        except Exception:
            logger.exception('Error durante la creación masiva de usuarios')
            return JsonResponse({"error": "No se pudieron crear los usuarios"}, status=400)

@login_required
def current_user(request):
    return JsonResponse(_build_auth_user_payload(request.user))

@csrf_exempt
def logout_view(request):
    """
    Vista para cerrar la sesión del usuario.
    
    Método POST:
      - Cierra la sesión y retorna un mensaje de éxito.
    Otros métodos:
      - Retorna error indicando que el método no está permitido.
    """
    if request.method == 'POST':
        logout(request)
        return JsonResponse({'message': 'Sesión cerrada con éxito'}, status=200)
    else:
        return JsonResponse({'error': 'Método no permitido'}, status=405)

@csrf_exempt
@ensure_csrf_cookie
def refresh_csrf_token(request):
    """
    Vista para refrescar y retornar el token CSRF.
    
    Retorna:
      - Un JSON con la clave 'csrfToken' obtenida desde la cookie CSRF.
    """
    return JsonResponse({"csrfToken": get_token(request)})


# Historaial

@staff_member_required
def logout_all_users(request):
    # Eliminar todas las sesiones activas
    Session.objects.all().delete()
    
    # Opcionalmente, puedes mostrar un mensaje de éxito
    messages.success(request, "Se ha cerrado la sesión de todos los usuarios.")
    
    # Redirigir a alguna página (por ejemplo, al panel de administración o inicio)
    return redirect('admin:index')


# from reportlab.lib.pagesizes import letter
# from reportlab.lib.units import inch
# from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
# from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, HRFlowable
