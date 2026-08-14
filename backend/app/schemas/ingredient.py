import uuid
from datetime import datetime

from pydantic import BaseModel


class IngredientOut(BaseModel):
    id: uuid.UUID
    name: str
    stock: float
    unit: str
    minimum_stock: float
    is_critical: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class IngredientCreate(BaseModel):
    name: str
    stock: float
    unit: str
    minimum_stock: float


class IngredientUpdate(BaseModel):
    name: str | None = None
    stock: float | None = None
    unit: str | None = None
    minimum_stock: float | None = None
