# Alto Chori

POS / cocina / admin para parrilla (desktop + API local).

## Qué incluye

- `frontend/` — React + Vite
- `backend/` — FastAPI + SQLite
- `desktop/` — Electron
- `Docs/` — especificación (sin credenciales)

## Seguridad

No se versionan:

- contraseñas reales (`seed_users.py`, `credentials.py`, `Docs/usuarios-alto-chori.txt`)
- instaladores / `.exe` / carpeta `desktop/release`
- bases de datos locales ni `.env`

Plantillas:

- `backend/seed_users.example.py`
- `backend/app/desktop/credentials.example.py`

Copiá las plantillas, poné tus claves locales y corré la app en tu máquina. El repo público no alcanza para entrar a una instalación real.

## Arranque rápido (dev)

```bash
# Backend
cd backend
python -m venv venv
# activar venv, luego:
pip install -r requirements.txt
# copiar seed_users.example.py → seed_users.py y editar
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend
cd frontend
npm install
npm run dev
```
