import uuid
import enum
from datetime import date, datetime
from typing import TYPE_CHECKING, List

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Numeric, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient
    from app.models.product import Product


class OrderStatus(str, enum.Enum):
    NEW = "NEW"
    PREPARING = "PREPARING"
    FINISHED = "FINISHED"


class OrderType(str, enum.Enum):
    LOCAL = "LOCAL"
    DELIVERY = "DELIVERY"


class PaymentMethod(str, enum.Enum):
    CASH = "CASH"
    QR = "QR"


class ModifierAction(str, enum.Enum):
    ADD = "ADD"
    REMOVE = "REMOVE"


class OrderItemModifier(Base):
    __tablename__ = "order_item_modifiers"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    order_item_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("order_items.id", ondelete="CASCADE"), nullable=False
    )
    ingredient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("ingredients.id"), nullable=False
    )
    action: Mapped[ModifierAction] = mapped_column(
        Enum(ModifierAction, native_enum=False), nullable=False
    )

    ingredient: Mapped["Ingredient"] = relationship("Ingredient", lazy="joined")


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("products.id"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(nullable=False)
    subtotal: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    product: Mapped["Product"] = relationship("Product", lazy="joined")
    modifiers: Mapped[List["OrderItemModifier"]] = relationship(
        "OrderItemModifier",
        cascade="all, delete-orphan",
        foreign_keys=[OrderItemModifier.order_item_id],
        lazy="selectin",
    )


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    customer_name: Mapped[str] = mapped_column(String(100), nullable=True)
    order_type: Mapped[OrderType] = mapped_column(Enum(OrderType, native_enum=False), nullable=False)
    payment_method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, native_enum=False), nullable=False
    )
    status: Mapped[OrderStatus] = mapped_column(
        Enum(OrderStatus, native_enum=False), default=OrderStatus.NEW, nullable=False
    )
    total: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    created_date: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    items: Mapped[List["OrderItem"]] = relationship(
        "OrderItem",
        cascade="all, delete-orphan",
        foreign_keys=[OrderItem.order_id],
        lazy="selectin",
    )
