"""Plantilla de credenciales desktop. Copiá a credentials.py (no se sube a git)."""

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
