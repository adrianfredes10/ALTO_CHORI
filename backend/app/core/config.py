import os
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings


def _is_truthy(value: str | None) -> bool:
    return value is not None and value.lower() in {"1", "true", "yes", "on"}


class Settings(BaseSettings):
    DATABASE_URL: str = ""
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    FRONTEND_URL: str = "http://localhost:3000"
    DESKTOP_MODE: bool = False
    DATA_DIR: str = ""
    API_HOST: str = "127.0.0.1"
    API_PORT: int = 8000

    class Config:
        env_file = ".env"

    @model_validator(mode="after")
    def validate_server_secrets(self) -> "Settings":
        if self.is_desktop:
            return self
        if not self.SECRET_KEY or len(self.SECRET_KEY) < 32:
            raise ValueError(
                "SECRET_KEY es obligatorio en modo servidor (mínimo 32 caracteres). "
                "Configuralo en .env o variables de entorno."
            )
        return self

    @property
    def is_desktop(self) -> bool:
        return self.DESKTOP_MODE or _is_truthy(os.environ.get("ALTOCHORI_DESKTOP"))

    @property
    def data_path(self) -> Path:
        if self.DATA_DIR:
            return Path(self.DATA_DIR)
        if self.is_desktop:
            return Path(os.environ.get("ALTOCHORI_DATA_DIR", Path.home() / ".altochori"))
        return Path(".")

    @property
    def database_url(self) -> str:
        if self.is_desktop:
            db_file = self.data_path / "altochori.db"
            return f"sqlite:///{db_file.as_posix()}"
        if self.DATABASE_URL:
            return self.DATABASE_URL
        raise ValueError("DATABASE_URL es obligatorio fuera del modo escritorio")

    @property
    def cors_origins(self) -> list[str]:
        origins = {
            self.FRONTEND_URL,
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:3747",
            "http://localhost:3747",
            "http://127.0.0.1:3748",
            "http://localhost:3748",
        }
        return sorted(origins)

    @property
    def cors_origin_regex(self) -> str | None:
        if self.is_desktop:
            # PC local + tablets en red privada (cualquier IP :3747/:3748)
            return r"https?://(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?"
        return None


settings = Settings()
