"""Smoke test contra la app desktop en local (API + WebSocket)."""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date

import socketio

BASE = os.environ.get("ALTOCHORI_API", "http://127.0.0.1:18747")
ADMIN = {
    "email": os.environ.get("ALTOCHORI_ADMIN_EMAIL", "admin@altochori.com"),
    "password": os.environ.get("ALTOCHORI_ADMIN_PASSWORD", ""),
}
CAJA = {
    "email": os.environ.get("ALTOCHORI_CAJA_EMAIL", "caja@altochori.com"),
    "password": os.environ.get("ALTOCHORI_CAJA_PASSWORD", ""),
}
COOK = {
    "email": os.environ.get("ALTOCHORI_COOK_EMAIL", "cocina@altochori.com"),
    "password": os.environ.get("ALTOCHORI_COOK_PASSWORD", ""),
}

results: list[tuple[str, bool, str]] = []


def record(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    mark = "OK" if ok else "FAIL"
    print(f"[{mark}] {name}" + (f" — {detail}" if detail else ""))


def req(method: str, path: str, token: str | None = None, body: dict | None = None, expect: int = 200):
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=15) as resp:
            raw = resp.read().decode("utf-8")
            payload = json.loads(raw) if raw else None
            ok = resp.status == expect
            return ok, resp.status, payload, None
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            payload = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            payload = raw
        return e.code == expect, e.code, payload, str(e)
    except Exception as e:  # noqa: BLE001
        return False, 0, None, str(e)


def login(creds: dict) -> str | None:
    ok, status, payload, err = req("POST", "/api/auth/login", body=creds)
    if not ok or not isinstance(payload, dict):
        record(f"login {creds['email']}", False, err or f"status={status} body={payload}")
        return None
    token = payload.get("access_token")
    record(f"login {creds['email']}", bool(token), f"role={payload.get('role')}")
    return token


def main() -> int:
    missing = [
        name
        for name in (
            "ALTOCHORI_ADMIN_PASSWORD",
            "ALTOCHORI_CAJA_PASSWORD",
            "ALTOCHORI_COOK_PASSWORD",
        )
        if not os.environ.get(name)
    ]
    if missing:
        print("Faltan variables de entorno: " + ", ".join(missing))
        return 2

    ok, status, payload, err = req("GET", "/api/health")
    record("health", ok and isinstance(payload, dict) and payload.get("status") == "ok", str(payload or err))

    # frontend static
    try:
        with urllib.request.urlopen("http://127.0.0.1:3747/", timeout=10) as resp:
            html = resp.read().decode("utf-8", errors="replace")
            record("frontend :3747", resp.status == 200 and ("html" in html.lower()), f"status={resp.status}")
    except Exception as e:  # noqa: BLE001
        record("frontend :3747", False, str(e))

    admin_token = login(ADMIN)
    caja_token = login(CAJA)
    cook_token = login(COOK)
    if not admin_token or not caja_token or not cook_token:
        print("\nAbort: no se pudo loguear todos los roles")
        return 1

    ok, status, me, err = req("GET", "/api/auth/me", token=admin_token)
    record("auth/me", ok and isinstance(me, dict) and me.get("email") == ADMIN["email"], str(me or err))

    ok, status, products, err = req("GET", "/api/products", token=caja_token)
    record("products list", ok and isinstance(products, list) and len(products) > 0, f"count={len(products) if isinstance(products, list) else 0}")

    ok, status, all_products, err = req("GET", "/api/products/all", token=admin_token)
    record("products/all admin", ok and isinstance(all_products, list), f"count={len(all_products) if isinstance(all_products, list) else 0}")

    ok, status, ingredients, err = req("GET", "/api/ingredients", token=admin_token)
    record("ingredients", ok and isinstance(ingredients, list) and len(ingredients) > 0, f"count={len(ingredients) if isinstance(ingredients, list) else 0}")

    ok, status, users, err = req("GET", "/api/users", token=admin_token)
    record("users admin", ok and isinstance(users, list) and len(users) >= 3, f"count={len(users) if isinstance(users, list) else 0}")

    ok, status, forbidden, err = req("GET", "/api/users", token=caja_token, expect=403)
    record("users denied for caja", ok, f"status={status}")

    ok, status, dash, err = req("GET", f"/api/dashboard/metrics?date={date.today().isoformat()}", token=admin_token)
    record("dashboard/metrics", ok and isinstance(dash, dict), f"status={status} keys={list(dash) if isinstance(dash, dict) else type(dash).__name__}")

    ok, status, history, err = req("GET", f"/api/history?date={date.today().isoformat()}", token=admin_token)
    record("history", ok and isinstance(history, dict), f"status={status}")

    ok, status, kitchen, err = req("GET", "/api/orders/active", token=cook_token)
    record("orders/active", ok and isinstance(kitchen, list), f"status={status} count={len(kitchen) if isinstance(kitchen, list) else 0}")

    product = None
    if isinstance(products, list) and products:
        product = next((p for p in products if p.get("name") == "Bebida"), products[0])
    order_id = None
    if product:
        body = {
            "customer_name": "Test Smoke",
            "order_type": "LOCAL",
            "payment_method": "CASH",
            "items": [{"product_id": product["id"], "quantity": 1, "modifiers": []}],
        }
        # wait for websocket listener
        events: dict[str, object] = {}
        sio = socketio.Client(reconnection=False)

        @sio.on("order:created")
        def on_created(data):  # noqa: ANN001
            events["order:created"] = data

        @sio.on("order:status_changed")
        def on_status(data):  # noqa: ANN001
            events["order:status_changed"] = data

        @sio.on("dashboard:refresh")
        def on_dash(_data):  # noqa: ANN001
            events["dashboard:refresh"] = True

        @sio.on("products:refresh")
        def on_prod(_data):  # noqa: ANN001
            events["products:refresh"] = True

        try:
            sio.connect(BASE, auth={"token": cook_token}, transports=["websocket", "polling"], wait_timeout=10)
            record("websocket connect (cook)", sio.connected, f"sid={getattr(sio, 'sid', None)}")
        except Exception as e:  # noqa: BLE001
            record("websocket connect (cook)", False, str(e))
            sio = None

        # also admin socket
        sio_admin = socketio.Client(reconnection=False)

        @sio_admin.on("dashboard:refresh")
        def on_dash_admin(_data):  # noqa: ANN001
            events["dashboard:refresh"] = True

        try:
            sio_admin.connect(BASE, auth={"token": admin_token}, transports=["websocket", "polling"], wait_timeout=10)
            record("websocket connect (admin)", sio_admin.connected)
        except Exception as e:  # noqa: BLE001
            record("websocket connect (admin)", False, str(e))
            sio_admin = None

        # bad token should fail
        sio_bad = socketio.Client(reconnection=False)
        try:
            sio_bad.connect(BASE, auth={"token": "invalid"}, transports=["websocket", "polling"], wait_timeout=5)
            record("websocket reject bad token", not sio_bad.connected, "connected unexpectedly")
            sio_bad.disconnect()
        except Exception:
            record("websocket reject bad token", True, "refused as expected")

        ok, status, order, err = req("POST", "/api/orders", token=caja_token, body=body, expect=201)
        if not ok and status == 200:
            ok = True
        record(
            "create order",
            ok and isinstance(order, dict) and "id" in order,
            f"status={status} body={order if not ok else {'total': order.get('total'), 'id': order.get('id')}}",
        )
        if isinstance(order, dict):
            order_id = order.get("id")

        # wait for WS events
        deadline = time.time() + 8
        while time.time() < deadline and "order:created" not in events:
            time.sleep(0.2)
        record("ws event order:created", "order:created" in events, str(type(events.get("order:created")).__name__))

        if order_id:
            ok, status, updated, err = req(
                "PATCH",
                f"/api/orders/{order_id}/status",
                token=cook_token,
                body={"status": "PREPARING"},
            )
            record("kitchen status -> PREPARING", ok and isinstance(updated, dict) and updated.get("status") == "PREPARING", f"status={status}")

            deadline = time.time() + 8
            while time.time() < deadline and "order:status_changed" not in events:
                time.sleep(0.2)
            record("ws event order:status_changed", "order:status_changed" in events)

            ok, status, finished, err = req(
                "PATCH",
                f"/api/orders/{order_id}/status",
                token=cook_token,
                body={"status": "FINISHED"},
            )
            record("kitchen status -> FINISHED", ok and isinstance(finished, dict) and finished.get("status") == "FINISHED", f"status={status}")

        # products refresh emit via product update noop-ish: create temporary? skip heavy
        if sio:
            sio.disconnect()
        if sio_admin:
            sio_admin.disconnect()
    else:
        record("create order", False, "no products")

    # stock endpoint
    ok, status, stock, err = req("GET", "/api/stock", token=admin_token)
    if not ok:
        ok, status, stock, err = req("GET", "/api/ingredients", token=admin_token)
    record("stock/ingredients readable", ok, f"status={status}")

    failed = [r for r in results if not r[1]]
    print("\n===== RESUMEN =====")
    print(f"Total: {len(results)} | OK: {len(results) - len(failed)} | FAIL: {len(failed)}")
    for name, ok, detail in failed:
        print(f" - {name}: {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
