from app.core.config import settings


def validate_settings() -> None:
    """Fallar rápido si la config de servidor es insegura o incompleta."""
    if settings.is_desktop:
        return

    if not settings.SECRET_KEY:
        raise RuntimeError("SECRET_KEY es obligatorio en modo servidor")

    if len(settings.SECRET_KEY) < 32:
        raise RuntimeError("SECRET_KEY debe tener al menos 32 caracteres en modo servidor")
