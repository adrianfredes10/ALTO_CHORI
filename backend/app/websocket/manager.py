import socketio

from app.core.config import settings
from app.core.security import decode_token

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*" if settings.is_desktop else settings.cors_origins,
)

ROOM_ALL = "room:all"
ROLE_ROOMS: dict[str, list[str]] = {
    "ADMIN": ["room:admin", "room:cashier", "room:cook"],
    "CASHIER": ["room:cashier"],
    "COOK": ["room:cook"],
}


def _normalize_role(raw_role: object) -> str:
    role = str(raw_role or "").upper()
    if role not in ROLE_ROOMS:
        raise ConnectionRefusedError("Invalid role")
    return role


@sio.event
async def connect(sid: str, environ: dict, auth: dict | None):
    token = auth.get("token") if auth else None
    if not token:
        raise ConnectionRefusedError("Token required")

    payload = decode_token(token)
    if not payload:
        raise ConnectionRefusedError("Invalid token")

    role = _normalize_role(payload.get("role"))
    await sio.save_session(sid, {"role": role})
    await sio.enter_room(sid, ROOM_ALL)

    for room in ROLE_ROOMS[role]:
        await sio.enter_room(sid, room)


@sio.event
async def disconnect(sid: str):
    pass


async def emit_order_created(order_data: dict) -> None:
    await sio.emit("order:created", order_data, room=ROOM_ALL)
    await sio.emit("dashboard:refresh", {}, room="room:admin")


async def emit_status_changed(data: dict) -> None:
    await sio.emit("order:status_changed", data, room=ROOM_ALL)
    await sio.emit("dashboard:refresh", {}, room="room:admin")


async def emit_stock_alert(ingredient_data: dict) -> None:
    await sio.emit("stock:alert", ingredient_data, room="room:admin")
    await sio.emit("stock:refresh", {}, room="room:admin")


async def emit_products_refresh() -> None:
    await sio.emit("products:refresh", {}, room=ROOM_ALL)


async def emit_stock_refresh() -> None:
    await sio.emit("stock:refresh", {}, room="room:admin")
