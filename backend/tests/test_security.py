from fastapi.testclient import TestClient

from tests.conftest import login

DEFAULT_PASSWORD = "cambiar-al-instalar"


def test_health(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_login_rejects_bad_credentials(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@altochori.com", "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_users_endpoint_denied_for_cashier(client: TestClient) -> None:
    token = login(client, "caja@altochori.com", DEFAULT_PASSWORD)
    response = client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


def test_users_endpoint_allowed_for_admin(client: TestClient) -> None:
    token = login(client, "admin@altochori.com", DEFAULT_PASSWORD)
    response = client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert len(response.json()) >= 3


def test_create_user_rejects_short_password(client: TestClient) -> None:
    token = login(client, "admin@altochori.com", DEFAULT_PASSWORD)
    response = client.post(
        "/api/users",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Test Corto",
            "email": "corto@altochori.com",
            "password": "123",
            "role": "CASHIER",
        },
    )
    assert response.status_code == 422


def test_order_rejects_empty_items(client: TestClient) -> None:
    token = login(client, "caja@altochori.com", DEFAULT_PASSWORD)
    response = client.post(
        "/api/orders",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "customer_name": "Cliente",
            "order_type": "LOCAL",
            "payment_method": "CASH",
            "items": [],
        },
    )
    assert response.status_code == 422


def test_order_rejects_invalid_quantity(client: TestClient) -> None:
    token = login(client, "caja@altochori.com", DEFAULT_PASSWORD)
    products = client.get(
        "/api/products",
        headers={"Authorization": f"Bearer {token}"},
    ).json()
    assert products

    response = client.post(
        "/api/orders",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "customer_name": "Cliente",
            "order_type": "LOCAL",
            "payment_method": "CASH",
            "items": [
                {
                    "product_id": products[0]["id"],
                    "quantity": 0,
                    "modifiers": [],
                }
            ],
        },
    )
    assert response.status_code == 422
