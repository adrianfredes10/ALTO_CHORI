# Alto Chori — Software Design Document (SDD)
**Versión:** 1.0  
**Estado:** Aprobado para implementación  
**Deploy target:** Railway (PostgreSQL managed + Next.js + FastAPI)

---

## 1. Resumen Ejecutivo

Sistema administrativo gastronómico interno para gestión de caja, cocina, stock, ventas y reportes. Panel único para operadores. Sin frontend cliente — los clientes acceden vía QR → Linktree → PDF carta o WhatsApp.

**Usuarios del sistema:** Admin, Cajero, Cocinero  
**Canales de acceso:** Panel web (tablet/notebook/celular del operador)  
**Criticidad:** Alta — operación real diaria

---

## 2. Alcance y Límites del Sistema

### ✅ IN SCOPE
- Sistema de login con JWT + RBAC
- Panel Caja: crear/editar pedidos con modificadores por producto
- Panel Cocina: visualización y gestión de estados en tiempo real
- Dashboard Admin: métricas del día, ventas, stock, pedidos
- Stock: gestión de ingredientes, alertas críticas, descuento automático
- Historial diario: filtro por fecha, métricas históricas
- Gestión de productos e ingredientes (CRUD admin)
- WebSockets para sincronización realtime entre roles
- RBAC: protección de rutas por rol

### ❌ OUT OF SCOPE (v1.0)
- Frontend cliente (carta digital, pedido online)
- Integración directa con WhatsApp API
- Facturación electrónica / AFIP
- Multi-sucursal
- App móvil nativa
- Pagos online

---

## 3. Stack Tecnológico

### Frontend
| Tecnología | Uso |
|---|---|
| Next.js 14 (App Router) | Framework principal |
| TypeScript strict | Tipado — sin `any` |
| Tailwind CSS | Estilos |
| shadcn/ui | Componentes base |
| Zustand | Estado global |
| React Hook Form + Zod | Formularios validados |
| Socket.IO Client | WebSockets |

### Backend
| Tecnología | Uso |
|---|---|
| FastAPI | API REST |
| Python 3.12 | Lenguaje |
| PostgreSQL 15 | Base de datos |
| SQLAlchemy 2.0 + Alembic | ORM + migraciones |
| JWT (python-jose) | Autenticación |
| Socket.IO (python-socketio) | WebSockets |
| Docker + docker-compose | Contenedores |

### Deploy
| Servicio | Uso |
|---|---|
| Railway | Hosting backend + PostgreSQL |
| Vercel | Hosting frontend Next.js |
| Railway PostgreSQL | Base de datos managed |

---

## 4. Arquitectura del Sistema

```
[Browser Admin]
      │
      ├── HTTPS REST ──► [FastAPI Backend] ──► [PostgreSQL]
      │                         │
      └── WebSocket ────────────┘
                                │
                         [Socket.IO Server]
                                │
              ┌─────────────────┼──────────────────┐
         [Caja]           [Cocina]            [Dashboard]
```

### Arquitectura de Carpetas

**Frontend `/client`**
```
app/
├── auth/login/
├── admin/
│   ├── dashboard/
│   ├── caja/
│   ├── cocina/
│   ├── stock/
│   ├── historial/
│   ├── productos/
│   └── ingredientes/
components/
├── orders/
├── products/
├── kitchen/
├── dashboard/
├── layout/
└── ui/
lib/
├── api/          # fetch wrappers tipados
├── socket/       # socket.io client setup
├── auth/         # JWT helpers
└── validators/   # schemas Zod
store/
├── authStore.ts
├── ordersStore.ts
├── kitchenStore.ts
├── dashboardStore.ts
└── productsStore.ts
types/
└── index.ts      # todos los tipos DTOs
```

**Backend `/backend`**
```
app/
├── auth/          # login, JWT
├── users/         # CRUD usuarios
├── products/      # CRUD productos
├── ingredients/   # CRUD ingredientes
├── orders/        # crear/editar pedidos
├── kitchen/       # cambio de estados
├── dashboard/     # métricas
├── stock/         # alertas, consumo
├── websocket/     # socket.io handlers
├── middleware/    # auth middleware
├── permissions/   # RBAC decorators
├── database/      # session, engine
└── core/          # config, settings
```

---

## 5. Modelo de Datos

### Tablas principales

```sql
-- Usuarios del sistema
users (
  id UUID PK,
  name VARCHAR,
  email VARCHAR UNIQUE,
  password_hash VARCHAR,
  role ENUM('ADMIN','CASHIER','COOK'),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP
)

-- Productos del menú
products (
  id UUID PK,
  name VARCHAR,
  price DECIMAL(10,2),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP
)

-- Ingredientes con stock
ingredients (
  id UUID PK,
  name VARCHAR,
  stock DECIMAL(10,3),
  unit VARCHAR,  -- 'unidad', 'kg', 'litro'
  minimum_stock DECIMAL(10,3),
  created_at TIMESTAMP
)

-- Relación producto-ingrediente (receta)
product_ingredients (
  product_id UUID FK → products,
  ingredient_id UUID FK → ingredients,
  quantity DECIMAL(10,3)
)

-- Pedidos
orders (
  id UUID PK,
  customer_name VARCHAR,
  order_type ENUM('LOCAL','DELIVERY'),
  payment_method ENUM('CASH','QR'),
  status ENUM('NEW','PREPARING','FINISHED'),
  total DECIMAL(10,2),
  created_at TIMESTAMP,
  created_date DATE  -- para filtro de historial diario
)

-- Items del pedido
order_items (
  id UUID PK,
  order_id UUID FK → orders,
  product_id UUID FK → products,
  quantity INTEGER,
  subtotal DECIMAL(10,2)
)

-- Modificadores de item (ingredientes agregados/quitados)
order_item_modifiers (
  id UUID PK,
  order_item_id UUID FK → order_items,
  ingredient_id UUID FK → ingredients,
  action ENUM('ADD','REMOVE')
)
```

### Índices críticos
```sql
CREATE INDEX idx_orders_date ON orders(created_date);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_ingredients_stock ON ingredients(stock) WHERE stock <= minimum_stock;
```

---

## 6. Sistema de Autenticación y RBAC

### Flujo de Login
```
POST /api/auth/login
  → validar email + password
  → generar JWT (exp: 8h)
  → devolver { access_token, role, user_id }
  → frontend: guardar en localStorage
  → redirigir según rol:
      ADMIN → /admin/dashboard
      CASHIER → /admin/caja
      COOK → /admin/cocina
```

### Matriz de Permisos

| Recurso | ADMIN | CASHIER | COOK |
|---|---|---|---|
| Ver dashboard | ✅ | ❌ | ❌ |
| Crear pedidos | ✅ | ✅ | ❌ |
| Editar pedidos | ✅ | ✅ | ❌ |
| Ver pedidos cocina | ✅ | ✅ | ✅ |
| Cambiar estado pedido | ✅ | ❌ | ✅ |
| Gestionar productos | ✅ | ❌ | ❌ |
| Gestionar ingredientes | ✅ | ❌ | ❌ |
| Ver stock | ✅ | ❌ | ❌ |
| Ver historial | ✅ | ❌ | ❌ |
| Gestionar usuarios | ✅ | ❌ | ❌ |

### Validación en Backend
Cada endpoint protegido valida en orden:
1. Header `Authorization: Bearer <token>` presente
2. JWT válido y no expirado
3. Usuario activo en DB
4. Rol permitido para ese recurso

---

## 7. WebSockets — Eventos Realtime

### Conexión
```
WS /ws
Headers: { Authorization: Bearer <token> }
```
Backend valida JWT + rol antes de aceptar conexión.

### Rooms por rol
- `room:caja` — cajeros y admin
- `room:cocina` — cocineros y admin
- `room:dashboard` — solo admin

### Eventos

| Evento | Emitido por | Recibe | Payload |
|---|---|---|---|
| `order:created` | Backend | cocina, dashboard | `Order` |
| `order:status_changed` | Backend | caja, cocina, dashboard | `{ order_id, status }` |
| `stock:updated` | Backend | dashboard | `{ ingredient_id, new_stock }` |
| `stock:alert` | Backend | dashboard | `{ ingredient_id, name, stock }` |
| `dashboard:metrics_updated` | Backend | dashboard | `DashboardMetrics` |

### Flujo al crear pedido
```
1. POST /api/orders/create
2. Backend: guardar pedido + items + modificadores
3. Backend: descontar stock de ingredientes
4. Backend: emit order:created → room:cocina + room:dashboard
5. Backend: emit stock:updated → room:dashboard
6. Si stock < minimum: emit stock:alert → room:dashboard
```

---

## 8. API Endpoints

### Auth
```
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

### Productos
```
GET    /api/products           # listar activos
GET    /api/products/all       # listar todos (admin)
POST   /api/products           # crear (admin)
PUT    /api/products/:id       # editar (admin)
DELETE /api/products/:id       # soft delete (admin)
GET    /api/products/:id/ingredients  # ingredientes del producto
```

### Ingredientes
```
GET    /api/ingredients        # listar con stock actual
POST   /api/ingredients        # crear (admin)
PUT    /api/ingredients/:id    # editar (admin)
GET    /api/ingredients/alerts # stock bajo minimum
```

### Pedidos
```
POST   /api/orders             # crear pedido (caja)
GET    /api/orders/active      # pedidos activos (caja + cocina)
GET    /api/orders/:id         # detalle pedido
PATCH  /api/orders/:id/status  # cambiar estado (cocina)
```

### Dashboard
```
GET /api/dashboard/today       # métricas del día actual
GET /api/dashboard/summary     # resumen general
```

### Historial
```
GET /api/history?date=YYYY-MM-DD   # pedidos de una fecha
GET /api/history/dates             # fechas disponibles
```

### Stock
```
GET  /api/stock                # stock actual de todos
PUT  /api/stock/:id            # ajuste manual de stock (admin)
GET  /api/stock/alerts         # ingredientes críticos
```

### Usuarios (admin)
```
GET    /api/users
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id
```

---

## 9. Paneles — Descripción Funcional

### Panel Caja (`/admin/caja`)
**Layout 3 columnas:**
- **Izquierda:** Grid de productos activos (botones grandes con nombre + precio)
- **Centro:** Configurador del producto seleccionado (toggle ingredientes ADD/REMOVE, tipo McDonald's)
- **Derecha:** Pedido actual (cliente, items, total, tipo LOCAL/DELIVERY, método EFECTIVO/QR)

**Flujo:**
1. Click producto → aparece en centro para configurar
2. Confirmar producto configurado → suma al pedido derecha
3. Completar nombre + tipo + pago → CONFIRMAR PEDIDO
4. POST al backend → limpia el estado → pedido aparece en cocina

### Panel Cocina (`/admin/cocina`)
**Layout 3 columnas (Kanban):**
- **NUEVOS** (borde verde): pedidos recién creados
- **EN PREPARACIÓN** (borde amarillo): pedidos tomados
- **FINALIZADOS** (borde gris): pedidos completados del día

**Cada card muestra:** número, cliente, productos + modificadores, tipo (LOCAL/DELIVERY), hora
**Acciones:** [TOMAR PEDIDO] / [FINALIZAR] → actualiza estado realtime

### Dashboard Admin (`/admin/dashboard`)
- Ventas del día: total $, cantidad pedidos, ticket promedio
- Split por método de pago: efectivo vs QR
- Estado cocina: pendientes / en preparación / finalizados
- Top productos vendidos (tabla)
- Alertas de stock (ingredientes bajo mínimo)

### Stock (`/admin/stock`)
- Tabla de ingredientes: nombre, stock actual, unidad, stock mínimo, estado
- Edición inline de stock
- Alertas visuales: rojo (stock 0), naranja (bajo mínimo)

### Historial (`/admin/historial`)
- Selector de fecha
- Lista de pedidos de esa fecha con detalles completos
- Métricas del día seleccionado

---

## 10. Diseño UI/UX

### Estilo general
- **Fondo:** `#0D0D0F` (casi negro)
- **Superficies:** `#141417`, `#1C1C21`
- **Acento primario:** `#F97316` (naranja fuego — identidad gastronómica)
- **Success:** `#22C55E`
- **Warning:** `#EAB308`
- **Danger:** `#EF4444`
- **Texto primario:** `#F5F5F5`
- **Texto secundario:** `#9CA3AF`

### Tipografía
- **Display/Headings:** `Space Grotesk` (bold, compacto)
- **UI/Body:** `Inter Variable`
- **Monospace (precios, números):** `JetBrains Mono`

### Principios UX
- Operación posible con máximo 3 clicks
- Botones grandes, táctiles (mín 44px touch target)
- Estados visuales inmediatos (loading, success, error)
- Sin modals innecesarios — acciones inline cuando posible
- Optimizado para tablet horizontal en caja/cocina

---

## 11. Performance y Seguridad

### Performance
- Lazy loading por ruta (Next.js code splitting automático)
- React.memo en cards de cocina (re-render solo al cambiar estado)
- Zustand con selectors específicos (no re-render global)
- Paginación en historial (50 pedidos por página)
- Debounce en búsquedas de ingredientes

### Seguridad
- JWT con expiración 8h
- Refresh token en localStorage, access token en memoria
- CORS configurado solo para origen del frontend
- Rate limiting en login (5 intentos / 15 min)
- Sanitización de inputs con Zod en frontend y Pydantic en backend
- WebSockets: validar JWT en cada evento, no solo en conexión

---

## 12. Plan de Deploy — Railway

### Servicios en Railway
1. **FastAPI** — Dockerfile Python
2. **PostgreSQL** — Plugin Railway
3. **Next.js frontend** → Vercel (free tier)

### Variables de entorno

**Backend:**
```
DATABASE_URL=postgresql://...
SECRET_KEY=<random 64 chars>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
FRONTEND_URL=https://alto-chori.vercel.app
```

**Frontend:**
```
NEXT_PUBLIC_API_URL=https://alto-chori.railway.app
NEXT_PUBLIC_WS_URL=wss://alto-chori.railway.app
```

### Docker Compose (desarrollo local)
```yaml
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: altochori
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: dev_password
    ports: ["5432:5432"]
  
  backend:
    build: ./backend
    depends_on: [db]
    ports: ["8000:8000"]
    environment:
      DATABASE_URL: postgresql://admin:dev_password@db:5432/altochori
  
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:8000
```

---

## 13. Deuda Técnica Planificada (v2.0)

| Item | Razón de diferir | Sprint target |
|---|---|---|
| Refresh token automático | V1 usa 8h de sesión, suficiente | v1.1 |
| Integración WhatsApp API | Requiere Meta Business verification | v2.0 |
| Reportes exportables PDF/Excel | No crítico para operación | v2.0 |
| Multi-sucursal | Scope excede MVP | v3.0 |
| Tests automatizados | Cursor generará junto con código | v1.1 |

---

## 14. Checklist de Validación Pre-Deploy

- [ ] Login funciona con los 3 roles
- [ ] Redirección correcta por rol post-login
- [ ] Crear pedido → aparece en cocina vía WebSocket (< 500ms)
- [ ] Cambiar estado en cocina → actualiza caja en tiempo real
- [ ] Stock se descuenta automáticamente al confirmar pedido
- [ ] Alerta de stock bajo aparece en dashboard
- [ ] Historial filtra correctamente por fecha
- [ ] Rutas protegidas rechazan tokens inválidos (401)
- [ ] Rutas de admin rechazan roles no-admin (403)
- [ ] Panel cocina funciona en tablet (horizontal)
- [ ] Panel caja funciona en tablet (horizontal)

