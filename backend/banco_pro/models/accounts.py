from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    display_name = models.CharField(max_length=150, blank=True, null=True)
    group = models.CharField(max_length=100)
    municipality = models.CharField(max_length=200)
    region = models.CharField(max_length=100)

    def __str__(self):
        return f"Perfil de {self.user.username}"

