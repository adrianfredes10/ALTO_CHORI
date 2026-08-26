import uuid
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient
from app.models.order import (
    ModifierAction,
    Order,
    OrderItem,
    OrderItemModifier,
    OrderStatus,
)
from app.models.product import Product
from app.schemas.order import OrderCreate
from app.utils.units import is_countable_unit
from app.websocket.manager import emit_order_created, emit_stock_alert

# Valid status transitions
_TRANSITIONS: dict[OrderStatus, OrderStatus] = {
    OrderStatus.NEW: OrderStatus.PREPARING,
    OrderStatus.PREPARING: OrderStatus.FINISHED,
}


def _portions_for_ingredient(modifiers, ingredient_id) -> int:
    mods = [m for m in modifiers if m.ingredient_id == ingredient_id]
    if any(m.action == ModifierAction.REMOVE for m in mods):
        return 0
    extras = sum(1 for m in mods if m.action == ModifierAction.ADD)
    return 1 + extras


def _required_stock(recipe_qty: float, portions: int, item_qty: int) -> float:
    return float(recipe_qty) * portions * item_qty


def _item_unit_price(product: Product, modifiers) -> float:
    """Precio base + extras cobrables solo en ingredientes por unidad."""
    unit = float(product.price)
    for pi in product.ingredients:
        ingredient = getattr(pi, "ingredient", None)
        unit_name = getattr(ingredient, "unit", None) if ingredient else None
        if not is_countable_unit(unit_name):
            continue
        portions = _portions_for_ingredient(modifiers, pi.ingredient_id)
        extras = max(0, portions - 1)
        if extras <= 0:
            continue
        extra_price = float(getattr(pi, "extra_price", 0) or 0)
        if extra_price > 0:
            unit += extras * extra_price
    return unit


async def create_order(db: Session, data: OrderCreate) -> Order:
    # 1. Validate all products exist and are active
    products_map: dict = {}
    for item_data in data.items:
        product = (
            db.query(Product)
            .filter(Product.id == item_data.product_id, Product.active.is_(True))
            .first()
        )
        if not product:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Producto {item_data.product_id} no existe o está inactivo",
            )
        products_map[str(item_data.product_id)] = product

    # 2 & 3. Calculate subtotals and total (incluye extras)
    item_subtotals: dict[int, float] = {}
    total = 0.0
    for idx, item_data in enumerate(data.items):
        product = products_map[str(item_data.product_id)]
        subtotal = _item_unit_price(product, item_data.modifiers) * item_data.quantity
        item_subtotals[idx] = subtotal
        total += subtotal

    # 4. Persist Order → Items → Modifiers in a single transaction
    try:
        order = Order(
            customer_name=data.customer_name,
            order_type=data.order_type,
            payment_method=data.payment_method,
            status=OrderStatus.NEW,
            total=total,
            created_date=date.today(),
        )
        db.add(order)
        db.flush()

        for idx, item_data in enumerate(data.items):
            product = products_map[str(item_data.product_id)]
            subtotal = item_subtotals[idx]

            order_item = OrderItem(
                order_id=order.id,
                product_id=item_data.product_id,
                quantity=item_data.quantity,
                subtotal=subtotal,
            )
            db.add(order_item)
            db.flush()

            for mod in item_data.modifiers:
                db.add(
                    OrderItemModifier(
                        order_item_id=order_item.id,
                        ingredient_id=mod.ingredient_id,
                        action=mod.action,
                    )
                )

        db.flush()

        # 5. Validar y descontar stock
        stock_alerts: list[Ingredient] = []
        stock_usage: dict[str, float] = {}

        for item_data in data.items:
            product = products_map[str(item_data.product_id)]

            for pi in product.ingredients:
                ing_key = str(pi.ingredient_id)
                portions = _portions_for_ingredient(item_data.modifiers, pi.ingredient_id)
                if portions == 0:
                    continue

                needed = _required_stock(float(pi.quantity), portions, item_data.quantity)
                stock_usage[ing_key] = stock_usage.get(ing_key, 0) + needed

        for ing_key, needed in stock_usage.items():
            ingredient = (
                db.query(Ingredient)
                .filter(Ingredient.id == uuid.UUID(ing_key))
                .first()
            )
            if not ingredient:
                continue
            if float(ingredient.stock) < needed:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Stock insuficiente de {ingredient.name}",
                )

        for ing_key, needed in stock_usage.items():
            ingredient = (
                db.query(Ingredient)
                .filter(Ingredient.id == uuid.UUID(ing_key))
                .first()
            )
            if ingredient:
                ingredient.stock = float(ingredient.stock) - needed
                db.flush()
                if float(ingredient.stock) <= float(ingredient.minimum_stock):
                    stock_alerts.append(ingredient)

        db.commit()
        db.refresh(order)

    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No se pudo crear el pedido. Probá de nuevo.",
        ) from exc

    # 7 & 8. Emit WebSocket events after commit
    from app.schemas.builders import build_order

    order_data = build_order(order)
    # Convert UUIDs/dates to strings for JSON serialization
    order_json = _serialize_order(order_data)

    await emit_order_created(order_json)

    for ing in stock_alerts:
        await emit_stock_alert(
            {
                "id": str(ing.id),
                "name": ing.name,
                "stock": float(ing.stock),
                "minimum_stock": float(ing.minimum_stock),
                "unit": ing.unit,
            }
        )

    return order


async def update_order_status(db: Session, order_id: str, new_status: OrderStatus) -> Order:
    order = db.query(Order).filter(Order.id == uuid.UUID(str(order_id))).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")

    expected_next = _TRANSITIONS.get(order.status)
    if expected_next != new_status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Transición inválida: {order.status} → {new_status}",
        )

    order.status = new_status
    db.commit()
    db.refresh(order)

    from app.schemas.builders import build_order

    order_json = _serialize_order(build_order(order))
    await emit_status_changed(order_json)

    return order


def get_active_orders(db: Session) -> list[Order]:
    return (
        db.query(Order)
        .filter(Order.status.in_([OrderStatus.NEW, OrderStatus.PREPARING]))
        .order_by(Order.created_at.asc())
        .all()
    )


def get_order_by_id(db: Session, order_id: str) -> Order:
    order = db.query(Order).filter(Order.id == uuid.UUID(str(order_id))).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado")
    return order


def _serialize_order(order_dict: dict) -> dict:
    """Convert non-JSON-serializable types to strings for WebSocket emission."""
    import uuid
    from datetime import date, datetime

    result = {}
    for k, v in order_dict.items():
        if isinstance(v, uuid.UUID):
            result[k] = str(v)
        elif isinstance(v, (datetime, date)):
            result[k] = v.isoformat()
        elif isinstance(v, list):
            result[k] = [_serialize_order(i) if isinstance(i, dict) else str(i) if isinstance(i, uuid.UUID) else i for i in v]
        elif hasattr(v, "value"):  # Enum
            result[k] = v.value
        else:
            result[k] = v
    return result


# Import here to avoid circular at module load
from app.websocket.manager import emit_status_changed  # noqa: E402
