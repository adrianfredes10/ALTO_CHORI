"""Validación de configuración al arrancar en modo servidor."""

import pytest

from app.core.startup import validate_settings


def test_validate_settings_requires_secret_key_in_server_mode(monkeypatch) -> None:
    monkeypatch.delenv("ALTOCHORI_DESKTOP", raising=False)
    monkeypatch.delenv("SECRET_KEY", raising=False)

    from app.core import config

    monkeypatch.setattr(config.settings, "SECRET_KEY", "", raising=False)
    monkeypatch.setattr(config.settings, "DESKTOP_MODE", False, raising=False)

    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        validate_settings()


def test_validate_settings_allows_desktop_without_secret_key(monkeypatch) -> None:
    monkeypatch.setenv("ALTOCHORI_DESKTOP", "true")

    from app.core import config

    monkeypatch.setattr(config.settings, "SECRET_KEY", "", raising=False)
    monkeypatch.setattr(config.settings, "DESKTOP_MODE", True, raising=False)

    validate_settings()
