def is_responsable(user):
    return user.is_authenticated and user.groups.filter(name='responsable').exists()


def is_project_manager(user):
    return user.is_authenticated and (
        user.is_staff or is_responsable(user)
    )


def can_access_owned_object(user, obj):
    return is_project_manager(user) or (
        user.is_authenticated and obj.user_id == user.id
    )
