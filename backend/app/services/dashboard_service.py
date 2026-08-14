from datetime import date

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.order import Order, OrderItem, OrderStatus, PaymentMethod
from app.models.product import Product
from app.schemas.dashboard import (
    DashboardMetrics,
    KitchenSummary,
    PaymentSplit,
    StockAlertOut,
    TopProduct,
)


def compute_metrics(db: Session, target_date: date) -> DashboardMetrics:
    orders = db.query(Order).filter(Order.created_date == target_date).all()

    total_revenue = sum(float(o.total) for o in orders)
    order_count = len(orders)
    average_ticket = total_revenue / order_count if order_count else 0.0

    cash = sum(float(o.total) for o in orders if o.payment_method == PaymentMethod.CASH)
    qr = sum(float(o.total) for o in orders if o.payment_method == PaymentMethod.QR)

    pending = sum(1 for o in orders if o.status == OrderStatus.NEW)
    preparing = sum(1 for o in orders if o.status == OrderStatus.PREPARING)
    finished = sum(1 for o in orders if o.status == OrderStatus.FINISHED)

    # Top products: aggregate order_items for these orders
    order_ids = [o.id for o in orders]
    top_rows: list[tuple] = []
    if order_ids:
        top_rows = (
            db.query(
                OrderItem.product_id,
                func.sum(OrderItem.quantity).label("qty"),
                func.sum(OrderItem.subtotal).label("rev"),
            )
            .filter(OrderItem.order_id.in_(order_ids))
            .group_by(OrderItem.product_id)
            .order_by(func.sum(OrderItem.quantity).desc())
            .limit(5)
            .all()
        )

    top_products: list[TopProduct] = []
    for row in top_rows:
        product = db.query(Product).filter(Product.id == row.product_id).first()
        top_products.append(
            TopProduct(
                product_id=row.product_id,
                name=product.name if product else "",
                quantity_sold=int(row.qty),
                revenue=float(row.rev),
            )
        )

    # Stock alerts
    all_ingredients = db.query(Ingredient).all()
    stock_alerts = [
        StockAlertOut(
            id=i.id,
            name=i.name,
            stock=float(i.stock),
            minimum_stock=float(i.minimum_stock),
            unit=i.unit,
            is_critical=i.is_critical,
        )
        for i in all_ingredients
        if i.is_critical
    ]

    return DashboardMetrics(
        date=target_date,
        total_revenue=total_revenue,
        order_count=order_count,
        average_ticket=average_ticket,
        payment_split=PaymentSplit(cash=cash, qr=qr),
        kitchen=KitchenSummary(pending=pending, preparing=preparing, finished=finished),
        top_products=top_products,
        stock_alerts=stock_alerts,
    )


def get_history_dates(db: Session) -> list[date]:
    rows = db.query(Order.created_date).distinct().order_by(Order.created_date.desc()).all()
    return [r.created_date for r in rows]
