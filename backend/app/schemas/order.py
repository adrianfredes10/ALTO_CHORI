import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.order import ModifierAction, OrderStatus, OrderType, PaymentMethod


class OrderItemModifierIn(BaseModel):
    ingredient_id: uuid.UUID
    action: ModifierAction


class OrderItemIn(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1, le=100)
    modifiers: list[OrderItemModifierIn] = []


class OrderItemModifierOut(BaseModel):
    id: uuid.UUID
    ingredient_id: uuid.UUID
    ingredient_name: str
    action: ModifierAction

    model_config = {"from_attributes": True}


class OrderItemOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    quantity: int
    subtotal: float
    modifiers: list[OrderItemModifierOut] = []

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: uuid.UUID
    customer_name: str | None
    order_type: OrderType
    payment_method: PaymentMethod
    status: OrderStatus
    total: float
    created_date: date
    created_at: datetime
    items: list[OrderItemOut] = []

    model_config = {"from_attributes": True}


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=120)
    order_type: OrderType
    payment_method: PaymentMethod
    items: list[OrderItemIn] = Field(..., min_length=1, max_length=50)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
