import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.permissions.rbac import all_roles, cashier_or_admin
from app.schemas.builders import build_order
from app.schemas.order import OrderCreate, OrderOut
from app.services.order_service import create_order, get_active_orders, get_order_by_id

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
async def post_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    _: User = Depends(cashier_or_admin),
):
    order = await create_order(db, payload)
    return build_order(order)


@router.get("/active", response_model=list[OrderOut])
def list_active(db: Session = Depends(get_db), _: User = Depends(all_roles)):
    return [build_order(o) for o in get_active_orders(db)]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(cashier_or_admin),
):
    return build_order(get_order_by_id(db, str(order_id)))
