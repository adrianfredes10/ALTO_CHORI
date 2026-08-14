import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.permissions.rbac import admin_only
from app.schemas.ingredient import IngredientOut
from app.services.stock_service import get_all_ingredients, get_critical_ingredients, update_stock
from app.websocket.manager import emit_stock_refresh

router = APIRouter(prefix="/stock", tags=["stock"])


class UpdateStockRequest(BaseModel):
    stock: float
    note: str | None = None


@router.get("", response_model=list[IngredientOut])
def list_stock(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return get_all_ingredients(db)


@router.get("/alerts", response_model=list[IngredientOut])
def stock_critical(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return get_critical_ingredients(db)


@router.put("/{ingredient_id}", response_model=IngredientOut)
async def adjust_stock(
    ingredient_id: uuid.UUID,
    payload: UpdateStockRequest,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    result = update_stock(db, str(ingredient_id), payload.stock)
    await emit_stock_refresh()
    return result
