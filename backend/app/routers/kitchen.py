import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.permissions.rbac import cook_or_admin
from app.schemas.builders import build_order
from app.schemas.order import OrderOut, OrderStatusUpdate
from app.services.order_service import update_order_status

router = APIRouter(prefix="/orders", tags=["kitchen"])


@router.patch("/{order_id}/status", response_model=OrderOut)
async def change_status(
    order_id: uuid.UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(cook_or_admin),
):
    order = await update_order_status(db, str(order_id), payload.status)
    return build_order(order)
