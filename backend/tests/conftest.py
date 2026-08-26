import os
import tempfile
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

TEST_DATA_DIR = tempfile.mkdtemp(prefix="altochori_test_")
os.environ["ALTOCHORI_DESKTOP"] = "true"
os.environ["DATA_DIR"] = TEST_DATA_DIR
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-minimum-32-chars"

from app.desktop.bootstrap import ensure_database  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def init_database() -> None:
    ensure_database()


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client


def login(client: TestClient, email: str, password: str) -> str:
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200, response.text
    return response.json()["access_token"]
