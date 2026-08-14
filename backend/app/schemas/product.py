import uuid
from datetime import datetime

from pydantic import BaseModel


class ProductIngredientOut(BaseModel):
    ingredient_id: uuid.UUID
    ingredient_name: str
    quantity: float
    unit: str
    stock: float
    extra_price: float = 0

    model_config = {"from_attributes": True}


class ProductIngredientIn(BaseModel):
    ingredient_id: uuid.UUID
    quantity: float
    extra_price: float = 0


class ProductOut(BaseModel):
    id: uuid.UUID
    name: str
    category: str | None = None
    subcategory: str | None = None
    price: float
    active: bool
    created_at: datetime
    ingredients: list[ProductIngredientOut] = []

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str
    category: str | None = None
    subcategory: str | None = None
    price: float
    ingredients: list[ProductIngredientIn] = []


class ProductUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    subcategory: str | None = None
    price: float | None = None
    active: bool | None = None
    ingredients: list[ProductIngredientIn] | None = None
