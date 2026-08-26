from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.startup import validate_settings
from app.middleware.security_headers import SecurityHeadersMiddleware
from app.routers import auth, dashboard, history, ingredients, kitchen, orders, products, stock, users
from app.websocket.manager import sio


@asynccontextmanager
async def lifespan(_app: FastAPI):
    validate_settings()
    if settings.is_desktop:
        from app.desktop.bootstrap import ensure_database

        ensure_database()
    yield


app = FastAPI(title="Alto Chori API", version="1.0.0", lifespan=lifespan)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(ingredients.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(kitchen.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(stock.router, prefix="/api")
app.include_router(history.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "desktop" if settings.is_desktop else "server"}


socket_app = socketio.ASGIApp(sio, app)
