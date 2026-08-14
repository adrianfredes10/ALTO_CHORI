import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.permissions.rbac import admin_only, all_roles
from app.schemas.ingredient import IngredientCreate, IngredientOut, IngredientUpdate
from app.services.stock_service import (
    create_ingredient,
    get_all_ingredients,
    get_critical_ingredients,
    update_ingredient,
)
from app.websocket.manager import emit_stock_refresh

router = APIRouter(prefix="/ingredients", tags=["ingredients"])


@router.get("", response_model=list[IngredientOut])
def list_ingredients(db: Session = Depends(get_db), _: User = Depends(all_roles)):
    return get_all_ingredients(db)


@router.get("/alerts", response_model=list[IngredientOut])
def stock_alerts(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return get_critical_ingredients(db)


@router.post("", response_model=IngredientOut, status_code=status.HTTP_201_CREATED)
async def create(
    payload: IngredientCreate,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    result = create_ingredient(db, payload.name, payload.stock, payload.unit, payload.minimum_stock)
    await emit_stock_refresh()
    return result


@router.put("/{ingredient_id}", response_model=IngredientOut)
async def update(
    ingredient_id: uuid.UUID,
    payload: IngredientUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    result = update_ingredient(db, str(ingredient_id), payload.name, payload.unit, payload.minimum_stock)
    await emit_stock_refresh()
    return result
