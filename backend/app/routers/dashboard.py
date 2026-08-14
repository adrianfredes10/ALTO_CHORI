from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.permissions.rbac import admin_only
from app.schemas.dashboard import DashboardMetrics
from app.services.dashboard_service import compute_metrics

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/today", response_model=DashboardMetrics)
def today_metrics(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return compute_metrics(db, date.today())


@router.get("/metrics", response_model=DashboardMetrics)
def metrics_by_date(
    target_date: date = Query(..., alias="date"),
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    return compute_metrics(db, target_date)