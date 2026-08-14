"""Plantilla de credenciales. Copiá a seed_users.py con las contraseñas reales."""

from app.models.user import Role

SEED_USERS = [
    {
        "name": "Admin",
        "email": "admin@altochori.com",
        "password": "CAMBIAR_POR_CONTRASENA_SEGURA",
        "role": Role.ADMIN,
    },
    {
        "name": "Cajero",
        "email": "caja@altochori.com",
        "password": "CAMBIAR_POR_CONTRASENA_SEGURA",
        "role": Role.CASHIER,
    },
    {
        "name": "Cocinero",
        "email": "cocina@altochori.com",
        "password": "CAMBIAR_POR_CONTRASENA_SEGURA",
        "role": Role.COOK,
    },
]
