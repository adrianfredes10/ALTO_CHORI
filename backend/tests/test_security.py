import os
import tempfile

_tmp = tempfile.mkdtemp(prefix="altochori-test-")
os.environ.setdefault("ALTOCHORI_DESKTOP", "true")
os.environ.setdefault("DATA_DIR", _tmp)
os.environ.setdefault("SECRET_KEY", "test-secret-key-with-enough-length-12345")

import pytest
from fastapi.testclient import TestClient

from app.desktop.bootstrap import ensure_database
from app.main import app

DEFAULT_PASSWORD = "cambiar-al-instalar"


@pytest.fixture(scope="session", autouse=True)
def _bootstrap_db() -> None:
    ensure_database()


@pytest.fixture
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


def _login(client: TestClient, email: str, password: str = DEFAULT_PASSWORD) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_login_invalid_credentials(client: TestClient) -> None:
    res = client.post(
        "/api/auth/login",
        json={"email": "admin@altochori.com", "password": "wrong-password"},
    )
    assert res.status_code == 401


def test_caja_cannot_list_users(client: TestClient) -> None:
    token = _login(client, "caja@altochori.com")
    res = client.get("/api/users", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 403
    assert "permisos" in res.json()["detail"].lower()


def test_admin_cannot_deactivate_self(client: TestClient) -> None:
    token = _login(client, "admin@altochori.com")
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).json()
    res = client.put(
        f"/api/users/{me['id']}",
        headers={"Authorization": f"Bearer {token}"},
        json={"is_active": False},
    )
    assert res.status_code == 400
    assert "propia cuenta" in res.json()["detail"].lower()


def test_create_user_rejects_weak_password(client: TestClient) -> None:
    token = _login(client, "admin@altochori.com")
    res = client.post(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Test",
            "email": "test-weak@altochori.com",
            "password": "123",
            "role": "CASHIER",
        },
    )
    assert res.status_code == 422


def test_security_headers(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
