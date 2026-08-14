"""
Servidor embebido para la app de escritorio.
Configura variables de entorno ANTES de importar la app.
"""
from __future__ import annotations

import json
import os
import secrets
import sys
from pathlib import Path


def _prepare_environment() -> tuple[str, int]:
    data_dir = Path(
        os.environ.get(
            "ALTOCHORI_DATA_DIR",
            Path.home() / "AppData" / "Roaming" / "alto-chori-desktop" / "data",
        )
    )
    data_dir.mkdir(parents=True, exist_ok=True)

    config_file = data_dir / "desktop.json"
    if config_file.exists():
        config = json.loads(config_file.read_text(encoding="utf-8"))
        secret_key = config.get("secret_key") or secrets.token_urlsafe(48)
    else:
        secret_key = secrets.token_urlsafe(48)
        config = {"secret_key": secret_key}
        config_file.write_text(json.dumps(config, indent=2), encoding="utf-8")

    host = os.environ.get("API_HOST", "0.0.0.0")
    port = int(os.environ.get("API_PORT", "18747"))

    os.environ["ALTOCHORI_DESKTOP"] = "true"
    os.environ["DESKTOP_MODE"] = "true"
    os.environ["DATA_DIR"] = str(data_dir)
    os.environ["SECRET_KEY"] = secret_key
    os.environ.setdefault("FRONTEND_URL", "http://127.0.0.1:3747")

    return host, port


def main() -> None:
    host, port = _prepare_environment()

    import uvicorn

    from app.desktop.bootstrap import ensure_database

    ensure_database()

    uvicorn.run(
        "app.main:socket_app",
        host=host,
        port=port,
        log_level="info",
        access_log=False,
    )


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
