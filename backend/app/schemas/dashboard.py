import uuid
from datetime import date

from pydantic import BaseModel


class PaymentSplit(BaseModel):
    cash: float
    qr: float


class KitchenSummary(BaseModel):
    pending: int
    preparing: int
    finished: int


class TopProduct(BaseModel):
    product_id: uuid.UUID
    name: str
    quantity_sold: int
    revenue: float


class StockAlertOut(BaseModel):
    id: uuid.UUID
    name: str
    stock: float
    minimum_stock: float
    unit: str
    is_critical: bool

    model_config = {"from_attributes": True}


class DashboardMetrics(BaseModel):
    date: date
    total_revenue: float
    order_count: int
    average_ticket: float
    payment_split: PaymentSplit
    kitchen: KitchenSummary
    top_products: list[TopProduct]
    stock_alerts: list[StockAlertOut]


class HistoryResponse(BaseModel):
    orders: list
    metrics: DashboardMetrics
    total: int
    page: int
