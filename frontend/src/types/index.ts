// ─── Enums ────────────────────────────────────────────────────────────────────
export type Role = 'ADMIN' | 'CASHIER' | 'COOK'
export type OrderStatus = 'NEW' | 'PREPARING' | 'FINISHED'
export type OrderType = 'LOCAL' | 'DELIVERY'
export type PaymentMethod = 'CASH' | 'QR'
export type ModifierAction = 'ADD' | 'REMOVE'

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
  role: Role
  user_id: string
  name: string
}

// ─── User ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string
  name: string
  email: string
  role: Role
  is_active: boolean
  created_at: string
}

export interface CreateUserRequest {
  name: string
  email: string
  password: string
  role: Role
}

export interface UpdateUserRequest {
  name?: string
  role?: Role
  is_active?: boolean
}

// ─── Ingredient ───────────────────────────────────────────────────────────────
export interface Ingredient {
  id: string
  name: string
  stock: number
  unit: string
  minimum_stock: number
  is_critical: boolean
  created_at: string
}

export interface CreateIngredientRequest {
  name: string
  stock: number
  unit: string
  minimum_stock: number
}

export interface UpdateIngredientRequest {
  name?: string
  unit?: string
  minimum_stock?: number
}

// ─── Product ──────────────────────────────────────────────────────────────────
export interface ProductIngredient {
  ingredient_id: string
  ingredient_name: string
  quantity: number
  unit: string
  stock: number
  /** Precio por cada unidad EXTRA (más allá de la normal). 0 = gratis. */
  extra_price: number
}

export interface Product {
  id: string
  name: string
  category: string | null
  subcategory: string | null
  price: number
  active: boolean
  created_at: string
  ingredients: ProductIngredient[]
}

export interface CreateProductRequest {
  name: string
  category?: string
  subcategory?: string
  price: number
  ingredients: { ingredient_id: string; quantity: number; extra_price?: number }[]
}

export interface UpdateProductRequest {
  name?: string
  price?: number
  active?: boolean
  ingredients?: { ingredient_id: string; quantity: number; extra_price?: number }[]
}

// ─── Order ────────────────────────────────────────────────────────────────────
export interface OrderItemModifier {
  id: string
  ingredient_id: string
  ingredient_name: string
  action: ModifierAction
}

export interface OrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  subtotal: number
  modifiers: OrderItemModifier[]
}

export interface Order {
  id: string
  customer_name: string | null
  order_type: OrderType
  payment_method: PaymentMethod
  status: OrderStatus
  total: number
  created_date: string
  created_at: string
  items: OrderItem[]
}

export interface CreateOrderItemModifierRequest {
  ingredient_id: string
  action: ModifierAction
}

export interface CreateOrderItemRequest {
  product_id: string
  quantity: number
  modifiers: CreateOrderItemModifierRequest[]
}

export interface CreateOrderRequest {
  customer_name?: string
  order_type: OrderType
  payment_method: PaymentMethod
  items: CreateOrderItemRequest[]
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface PaymentSplit {
  cash: number
  qr: number
}

export interface KitchenSummary {
  pending: number
  preparing: number
  finished: number
}

export interface TopProduct {
  product_id: string
  name: string
  quantity_sold: number
  revenue: number
}

export interface DashboardMetrics {
  date: string
  total_revenue: number
  order_count: number
  average_ticket: number
  payment_split: PaymentSplit
  kitchen: KitchenSummary
  top_products: TopProduct[]
  stock_alerts: Ingredient[]
}

export interface HistoryResponse {
  orders: Order[]
  metrics: DashboardMetrics
  total: number
  page: number
}

// ─── Order Draft (local state for caja) ──────────────────────────────────────
export interface OrderDraftModifier {
  ingredient_id: string
  ingredient_name: string
  action: ModifierAction
}

export interface OrderDraftItem {
  id: string
  product: Product
  quantity: number
  modifiers: OrderDraftModifier[]
  subtotal: number
}

export interface OrderDraft {
  customer_name: string
  order_type: OrderType
  payment_method: PaymentMethod
  items: OrderDraftItem[]
}
