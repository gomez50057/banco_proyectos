JAZZMIN_SETTINGS = {
    "site_title": "Mi Administración",
    "site_header": "Panel de Administración",
    "site_brand": "Admin",
    "site_logo": "path/estrella.webp",
    "login_logo": "path/logo.webp",
    "welcome_sign": "Bienvenido al Panel de Administración",
    "show_sidebar": True,
    "navigation_expanded": True,
    "hide_apps": [],
    "hide_models": [],
    "order_with_respect_to": ["auth", "banco_pro", "another_app"],
    "icons": {
        "auth": "fas fa-users-cog",
        "auth.user": "fas fa-user",
        "auth.Group": "fas fa-users",
        "banco_pro.Project": "fas fa-project-diagram",
    },
    "custom_links": {
        "your_app_name": [{
            "name": "Ver Proyectos",
            "url": "/admin/projects/",
            "icon": "fas fa-list",
            "permissions": ["banco_pro.view_formproject"]
        }]
    },
    # "custom_links": {
    #     "banco_pro": [{
    #         "name": "Enlace Personalizado",
    #         "url": "https://www.example.com",
    #         "icon": "fas fa-external-link-alt",
    #         "permissions": ["banco_pro.view_project"]
    #     }]
    # },
    # "custom_links": {
    #     "auth": [{
    #         "name": "Historial",
    #         "url": "admin:simple_history_dashboard",
    #         "icon": "fas fa-history",
    #         "permissions": ["auth.view_user"]
    #     }]
    # },
    "usermenu_links": [
        {"name": "Soporte", "url": "https://www.example.com/support", "new_window": True},
        {"model": "auth.user"}
    ],
    "changeform_format": "horizontal_tabs",
    "changeform_format_overrides": {
        "auth.user": "collapsible",
        "auth.group": "vertical_tabs"
    },
    "related_modal_active": False,
    "custom_css": "path/custom.css",
    "custom_js": "path/custom.js",
    "show_ui_builder": True,
}

JAZZMIN_UI_TWEAKS = {
    "navbar_small_text": False,
    "footer_small_text": False,
    "body_small_text": False,
    "brand_small_text": False,
    "brand_colour": False,
    "accent": "accent-lightblue",
    "navbar": "navbar-dark",
    "no_navbar_border": False,
    "navbar_fixed": False,
    "layout_boxed": False,
    "footer_fixed": False,
    "sidebar_fixed": True,
    "sidebar": "sidebar-dark-lightblue",
    "sidebar_nav_small_text": False,
    "sidebar_disable_expand": False,
    "sidebar_nav_child_indent": False,
    "sidebar_nav_compact_style": False,
    "sidebar_nav_legacy_style": False,
    "sidebar_nav_flat_style": False,
    "theme": "pulse",
    "dark_mode_theme": "solar",
    "button_classes": {
        "primary": "btn-primary",
        "secondary": "btn-secondary",
        "info": "btn-outline-info",
        "warning": "btn-outline-warning",
        "danger": "btn-outline-danger",
        "success": "btn-outline-success"
    },
    "actions_sticky_top": False
}
