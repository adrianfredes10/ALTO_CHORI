# CURSOR PROMPT — Alto Chori Sistema Gastronómico
## Prompt de Inicialización de Proyecto (usar en chat de Cursor)

---

Vamos a construir **Alto Chori**, un sistema administrativo gastronómico completo. Leer TODO antes de escribir una sola línea de código.

## Stack

**Frontend:** Next.js 14 (App Router), TypeScript strict, Tailwind CSS, shadcn/ui, Zustand, React Hook Form + Zod, Socket.IO client  
**Backend:** FastAPI, Python 3.12, PostgreSQL, SQLAlchemy 2.0, Alembic, JWT, Socket.IO, Docker

## Estructura de monorepo

```
alto-chori/
├── frontend/     ← Next.js
├── backend/      ← FastAPI
├── docker-compose.yml
└── README.md
```

---

## FASE 1 — Scaffolding base

### 1.1 Inicializar monorepo

```bash
mkdir alto-chori && cd alto-chori
# Frontend
npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir --import-alias "@/*"
# Backend
mkdir backend && cd backend
python -m venv venv
```

### 1.2 Instalar dependencias frontend

```bash
cd frontend
npx shadcn@latest init
npx shadcn@latest add button card badge input label select separator skeleton toast
npm install zustand react-hook-form @hookform/resolvers zod socket.io-client axios
npm install -D @types/node
```

### 1.3 Instalar dependencias backend

```bash
cd backend
pip install fastapi uvicorn[standard] sqlalchemy alembic psycopg2-binary python-jose[cryptography] passlib[bcrypt] python-dotenv python-socketio pydantic-settings
pip freeze > requirements.txt
```

### 1.4 Docker Compose raíz

Crear `docker-compose.yml`:

```yaml
version: '3.9'
services:
  db:
    image: postgres:15-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: altochori
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: dev_password_local
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      - db
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql://admin:dev_password_local@db:5432/altochori
      SECRET_KEY: dev_secret_key_change_in_production_minimum_64_chars_long_abc123
      ALGORITHM: HS256
      ACCESS_TOKEN_EXPIRE_MINUTES: 480
      FRONTEND_URL: http://localhost:3000
    volumes:
      - ./backend:/app

volumes:
  postgres_data:
```

### 1.5 Dockerfile backend

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

---

## FASE 2 — Backend completo

### 2.1 Estructura de carpetas backend

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   └── security.py
│   ├── database/
│   │   ├── base.py
│   │   └── session.py
│   ├── models/
│   │   ├── user.py
│   │   ├── product.py
│   │   ├── ingredient.py
│   │   └── order.py
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── product.py
│   │   ├── ingredient.py
│   │   ├── order.py
│   │   └── dashboard.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── products.py
│   │   ├── ingredients.py
│   │   ├── orders.py
│   │   ├── kitchen.py
│   │   ├── dashboard.py
│   │   ├── stock.py
│   │   └── history.py
│   ├── services/
│   │   ├── auth_service.py
│   │   ├── order_service.py
│   │   ├── stock_service.py
│   │   └── dashboard_service.py
│   ├── middleware/
│   │   └── auth.py
│   ├── permissions/
│   │   └── rbac.py
│   └── websocket/
│       └── manager.py
├── alembic/
├── alembic.ini
├── Dockerfile
└── requirements.txt
```

### 2.2 Core config (`app/core/config.py`)

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    FRONTEND_URL: str = "http://localhost:3000"

    class Config:
        env_file = ".env"

settings = Settings()
```

### 2.3 Enums y modelos SQLAlchemy

**`app/models/user.py`:**
```python
import enum, uuid
from sqlalchemy import Column, String, Boolean, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.database.base import Base

class Role(str, enum.Enum):
    ADMIN = "ADMIN"
    CASHIER = "CASHIER"
    COOK = "COOK"

class User(Base):
    __tablename__ = "users"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(Role), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
```

**`app/models/order.py`** — incluir:
- `OrderStatus` enum: NEW, PREPARING, FINISHED
- `OrderType` enum: LOCAL, DELIVERY
- `PaymentMethod` enum: CASH, QR
- `ModifierAction` enum: ADD, REMOVE
- Modelos: Order, OrderItem, OrderItemModifier
- Relaciones SQLAlchemy con `relationship()` y cascade

**`app/models/product.py`** — incluir:
- Modelo Product (id, name, price, active, created_at)
- Modelo ProductIngredient (product_id FK, ingredient_id FK, quantity)
- Relaciones con back_populates

**`app/models/ingredient.py`** — incluir:
- Modelo Ingredient (id, name, stock, unit, minimum_stock, created_at)
- Property `is_critical`: `stock <= minimum_stock`

### 2.4 RBAC (`app/permissions/rbac.py`)

```python
from fastapi import Depends, HTTPException, status
from app.middleware.auth import get_current_user
from app.models.user import User, Role
from typing import List

def require_roles(roles: List[Role]):
    def checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return checker

# Shortcuts
admin_only = require_roles([Role.ADMIN])
cashier_or_admin = require_roles([Role.ADMIN, Role.CASHIER])
all_roles = require_roles([Role.ADMIN, Role.CASHIER, Role.COOK])
```

### 2.5 WebSocket Manager (`app/websocket/manager.py`)

```python
import socketio
from app.core.security import decode_token

sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins="*"
)

@sio.event
async def connect(sid, environ, auth):
    token = auth.get("token") if auth else None
    if not token:
        raise ConnectionRefusedError("Token required")
    user = decode_token(token)
    if not user:
        raise ConnectionRefusedError("Invalid token")
    # Join rooms based on role
    role = user.get("role")
    await sio.enter_room(sid, f"room:{role.lower()}")
    if role == "ADMIN":
        await sio.enter_room(sid, "room:cashier")
        await sio.enter_room(sid, "room:cook")
        await sio.enter_room(sid, "room:admin")

async def emit_order_created(order_data: dict):
    await sio.emit("order:created", order_data, room="room:cook")
    await sio.emit("order:created", order_data, room="room:admin")

async def emit_status_changed(data: dict):
    await sio.emit("order:status_changed", data, room="room:cashier")
    await sio.emit("order:status_changed", data, room="room:admin")

async def emit_stock_alert(ingredient_data: dict):
    await sio.emit("stock:alert", ingredient_data, room="room:admin")
```

### 2.6 `app/main.py`

```python
import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.websocket.manager import sio
from app.routers import auth, users, products, ingredients, orders, kitchen, dashboard, stock, history

app = FastAPI(title="Alto Chori API", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(ingredients.router, prefix="/api/ingredients", tags=["ingredients"])
app.include_router(orders.router, prefix="/api/orders", tags=["orders"])
app.include_router(kitchen.router, prefix="/api/orders", tags=["kitchen"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(stock.router, prefix="/api/stock", tags=["stock"])
app.include_router(history.router, prefix="/api/history", tags=["history"])

# Mount Socket.IO
socket_app = socketio.ASGIApp(sio, app)
```

### 2.7 Order Service (`app/services/order_service.py`)

Lógica crítica — implementar en este orden:
1. Validar que todos los products existen y están activos
2. Calcular subtotales por item (product.price × quantity)
3. Calcular total del pedido
4. Guardar Order → OrderItems → OrderItemModifiers (en transacción)
5. Para cada OrderItem: descontar stock por cada ProductIngredient  
   - Solo descontar si modifier.action != REMOVE para ese ingrediente
   - Si modifier.action == ADD, sumar al consumo
6. Verificar si algún ingrediente quedó bajo minimum_stock
7. Emitir `order:created` vía WebSocket
8. Si hay alertas de stock: emitir `stock:alert`
9. Return Order completo con todos los joins

### 2.8 Migración inicial Alembic

```bash
cd backend
alembic init alembic
# Configurar alembic.ini con DATABASE_URL desde env
alembic revision --autogenerate -m "initial_schema"
alembic upgrade head
```

### 2.9 Seed de datos inicial

Crear `backend/seed.py` que inserte:
- 1 usuario ADMIN: admin@altochori.com / admin123
- 1 usuario CASHIER: caja@altochori.com / caja123  
- 1 usuario COOK: cocina@altochori.com / cocina123
- 5 ingredientes con stock: chorizo, pan, chimichurri, cebolla, bebida
- 3 productos: Choripán Clásico ($2500), Completo ($3000), Bebida ($800)
- Relaciones producto-ingrediente configuradas

---

## FASE 3 — Frontend completo

### 3.1 Estructura frontend

```
frontend/
├── app/
│   ├── auth/
│   │   └── login/
│   │       └── page.tsx
│   ├── admin/
│   │   ├── layout.tsx          ← sidebar + auth guard
│   │   ├── dashboard/page.tsx
│   │   ├── caja/page.tsx
│   │   ├── cocina/page.tsx
│   │   ├── stock/page.tsx
│   │   ├── historial/page.tsx
│   │   ├── productos/page.tsx
│   │   └── ingredientes/page.tsx
│   ├── layout.tsx
│   └── page.tsx                ← redirect a /auth/login
├── components/
│   ├── orders/
│   │   ├── ProductGrid.tsx
│   │   ├── OrderBuilder.tsx
│   │   ├── ProductConfigurator.tsx
│   │   └── OrderSummary.tsx
│   ├── kitchen/
│   │   ├── KitchenBoard.tsx
│   │   └── KitchenCard.tsx
│   ├── dashboard/
│   │   ├── MetricsCards.tsx
│   │   ├── TopProducts.tsx
│   │   └── StockAlerts.tsx
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   └── ui/                     ← shadcn/ui
├── lib/
│   ├── api.ts                  ← axios instance configurado
│   ├── socket.ts               ← socket.io client singleton
│   └── utils.ts
├── store/
│   ├── authStore.ts
│   ├── ordersStore.ts
│   ├── kitchenStore.ts
│   ├── dashboardStore.ts
│   └── productsStore.ts
├── types/
│   └── index.ts                ← TODOS los tipos TypeScript
└── hooks/
    ├── useSocket.ts
    ├── useOrders.ts
    └── useDashboard.ts
```

### 3.2 Tipos TypeScript (`types/index.ts`)

Definir interfaces estrictas para TODOS los modelos del OpenAPI spec:
```typescript
export type Role = 'ADMIN' | 'CASHIER' | 'COOK'
export type OrderStatus = 'NEW' | 'PREPARING' | 'FINISHED'
export type OrderType = 'LOCAL' | 'DELIVERY'
export type PaymentMethod = 'CASH' | 'QR'
export type ModifierAction = 'ADD' | 'REMOVE'

export interface User { ... }
export interface Product { ... }
export interface Ingredient { ... }
export interface ProductIngredient { ... }
export interface Order { ... }
export interface OrderItem { ... }
export interface OrderItemModifier { ... }
export interface DashboardMetrics { ... }
// + todos los Request/Response types
```

### 3.3 API client (`lib/api.ts`)

```typescript
import axios from 'axios'

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      window.location.href = '/auth/login'
    }
    return Promise.reject(error)
  }
)
```

### 3.4 Auth Store (`store/authStore.ts`)

```typescript
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}
```

Persistir con `zustand/middleware persist` en localStorage.

### 3.5 Socket singleton (`lib/socket.ts`)

```typescript
import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

export function getSocket(token: string): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      auth: { token },
      transports: ['websocket'],
    })
  }
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}
```

### 3.6 Diseño UI — Paleta y tokens

Configurar `tailwind.config.ts` con colores custom:
```typescript
colors: {
  surface: {
    DEFAULT: '#0D0D0F',
    2: '#141417',
    3: '#1C1C21',
  },
  brand: {
    DEFAULT: '#F97316',    // naranja fuego
    hover: '#EA6C10',
  },
  success: '#22C55E',
  warning: '#EAB308',
  danger: '#EF4444',
  text: {
    primary: '#F5F5F5',
    secondary: '#9CA3AF',
    muted: '#6B7280',
  }
}
```

**Fuentes:** Agregar a `app/layout.tsx`:
```typescript
import { Space_Grotesk, Inter } from 'next/font/google'
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' })
const inter = Inter({ subsets: ['latin'], variable: '--font-body' })
```

---

## FASE 4 — Pantallas principales

### 4.1 Login (`app/auth/login/page.tsx`)

- Fondo `surface.DEFAULT` (#0D0D0F)
- Card centrado, logo/título "Alto Chori" en naranja
- Form: email + password con React Hook Form + Zod
- Submit llama `authStore.login()`
- Loading state en botón
- Error inline bajo el form
- Redirect automático por rol post-login

### 4.2 Panel Caja (`app/admin/caja/page.tsx`)

**Layout 3 columnas fijas, altura viewport completa:**

**Columna izquierda (30%):** ProductGrid
- Grid 2 cols de botones grandes (min 80px alto)
- Cada botón: nombre + precio, fondo `surface.3`, border naranja al seleccionar
- Filtro por búsqueda arriba
- Solo productos activos

**Columna centro (35%):** ProductConfigurator
- Aparece cuando un producto está seleccionado
- Nombre del producto como heading
- Lista de ingredientes del producto
- Cada ingrediente: toggle checkbox (✓ incluir / ✗ quitar)
- Botón "Agregar al pedido" → naranja, grande

**Columna derecha (35%):** OrderSummary
- Input nombre cliente top
- Select LOCAL / DELIVERY (botones radio visuales)
- Lista de items agregados con cantidad + subtotal
- Botones +/- cantidad por item
- Botón eliminar item
- Select EFECTIVO / QR (botones radio visuales)
- Total grande en naranja
- Botón "CONFIRMAR PEDIDO" grande, naranja, full width
- Estado loading mientras envía
- Limpiar estado al confirmar exitosamente

**Store:** `ordersStore.ts` con:
- `currentOrder: OrderDraft`
- `addItem(product, modifiers)`
- `removeItem(id)`
- `updateQuantity(id, qty)`
- `setCustomerName(name)`
- `setOrderType(type)`
- `setPaymentMethod(method)`
- `clearOrder()`
- `submitOrder()` → POST /api/orders

### 4.3 Panel Cocina (`app/admin/cocina/page.tsx`)

**Layout Kanban 3 columnas:**
- **NUEVOS**: borde izquierdo verde `#22C55E`
- **EN PREPARACIÓN**: borde izquierdo amarillo `#EAB308`
- **FINALIZADOS**: borde izquierdo gris `#4B5563`

**KitchenCard componente:**
- Número de pedido + hora (font mono)
- Badge LOCAL (verde) / DELIVERY (naranja)
- Nombre cliente
- Lista items con modificadores (✓ add / ✕ remove)
- Botón acción: `[TOMAR PEDIDO]` en nuevos / `[FINALIZAR]` en preparación
- React.memo — solo re-render si cambia el pedido

**WebSocket:**
- `order:created` → agrega a columna NUEVOS
- `order:status_changed` → mueve entre columnas

### 4.4 Dashboard (`app/admin/dashboard/page.tsx`)

Grid layout responsive:
- Fila 1: 4 MetricsCards (Total $, Pedidos, Ticket promedio, Pendientes cocina)
- Fila 2: Split pagos (barra visual EFECTIVO vs QR) + Top 5 productos (tabla)
- Fila 3: StockAlerts (cards rojas para críticos)

Poll cada 30s O actualizar vía WS `dashboard:metrics_updated`.

### 4.5 Historial (`app/admin/historial/page.tsx`)

- Date picker top
- Al seleccionar fecha: GET /api/history?date=...
- Métricas del día seleccionado (mismas cards que dashboard)
- Tabla paginada de pedidos con filtros

---

## FASE 5 — Middleware y Guards

### 5.1 Route guard frontend

`app/admin/layout.tsx`:
```typescript
// Client component
// Verificar token en localStorage
// Si no hay token → redirect /auth/login
// Si hay token pero rol no tiene acceso a esa ruta → redirect a su ruta default
// Conectar socket al montar
// Desconectar socket al desmontar
```

### 5.2 Auth middleware backend

`app/middleware/auth.py`:
```python
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    # Decodificar JWT
    # Verificar no expirado
    # Buscar usuario en DB
    # Verificar is_active = True
    # Return User o raise 401
```

---

## REGLAS ABSOLUTAS PARA CURSOR

1. **TypeScript strict — CERO `any`** — si no sabés el tipo, definirlo en `types/index.ts`
2. **Componentes máx 150 líneas** — si supera, extraer sub-componentes
3. **Zustand con selectors específicos** — `useAuthStore(s => s.user)` no `useAuthStore()`
4. **Zod schemas en todos los forms** — sin validación manual
5. **React.memo en cards de cocina** — son los componentes más críticos de performance
6. **Todos los endpoints backend protegidos** — sin endpoint sin `Depends(get_current_user)`
7. **Transacciones DB en order service** — todo en un `with db.begin():`
8. **Soft delete** — nunca `DELETE` físico en users ni products
9. **Manejo de errores en todas las mutations** — toast de error siempre
10. **No mezclar lógica de negocio en componentes** — va en services (backend) o stores (frontend)

---

## ORDEN DE IMPLEMENTACIÓN RECOMENDADO

```
1. docker-compose.yml + Dockerfile backend
2. Backend: modelos SQLAlchemy + Alembic migration
3. Backend: auth (login, JWT, middleware)
4. Backend: CRUD productos + ingredientes
5. Backend: order service (lógica completa)
6. Backend: WebSocket manager
7. Backend: dashboard + history endpoints
8. Seed de datos
9. Frontend: tipos + api client + socket
10. Frontend: auth stores + login page
11. Frontend: layout + route guards
12. Frontend: panel caja (el más complejo)
13. Frontend: panel cocina
14. Frontend: dashboard
15. Frontend: stock + historial + productos + ingredientes
```

---

## VALIDACIÓN FINAL

Antes de considerar completo, verificar:
- [ ] Login con los 3 roles y redirección correcta
- [ ] Caja: crear pedido con modificadores → aparece en cocina < 1s (WS)
- [ ] Cocina: TOMAR → EN PREPARACIÓN, FINALIZAR → FINALIZADO (realtime en caja)
- [ ] Stock se descuenta automáticamente
- [ ] Dashboard muestra métricas del día actual
- [ ] Historial filtra por fecha correctamente
- [ ] Rutas admin protegidas (probar con token vencido → redirect login)
- [ ] Panel cocina en tablet horizontal se ve bien
