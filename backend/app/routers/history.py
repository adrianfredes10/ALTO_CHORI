from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.order import Order
from app.models.user import User
from app.permissions.rbac import admin_only
from app.schemas.builders import build_order
from app.schemas.dashboard import DashboardMetrics, HistoryResponse
from app.services.dashboard_service import compute_metrics, get_history_dates

router = APIRouter(prefix="/history", tags=["history"])


@router.get("", response_model=HistoryResponse)
def get_history(
    target_date: date = Query(..., alias="date"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    total = db.query(Order).filter(Order.created_date == target_date).count()
    offset = (page - 1) * limit

    orders = (
        db.query(Order)
        .filter(Order.created_date == target_date)
        .order_by(Order.created_at.asc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    metrics = compute_metrics(db, target_date)

    return HistoryResponse(
        orders=[build_order(o) for o in orders],
        metrics=metrics,
        total=total,
        page=page,
    )


@router.get("/dates", response_model=list[date])
def available_dates(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return get_history_dates(db)
