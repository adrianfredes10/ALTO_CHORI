import uuid
from datetime import datetime
from typing import TYPE_CHECKING, List

from sqlalchemy import Boolean, ForeignKey, Numeric, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient


class ProductIngredient(Base):
    __tablename__ = "product_ingredients"

    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("products.id", ondelete="CASCADE"), primary_key=True
    )
    ingredient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("ingredients.id", ondelete="CASCADE"), primary_key=True
    )
    quantity: Mapped[float] = mapped_column(Numeric(10, 3), nullable=False)
    # Precio por cada unidad EXTRA (más allá de la porción normal). 0 = gratis / sin cobro.
    extra_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0)

    ingredient: Mapped["Ingredient"] = relationship("Ingredient", lazy="joined")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str | None] = mapped_column(String(80), nullable=True)
    subcategory: Mapped[str | None] = mapped_column(String(80), nullable=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now(), nullable=False)

    ingredients: Mapped[List["ProductIngredient"]] = relationship(
        "ProductIngredient",
        cascade="all, delete-orphan",
        foreign_keys=[ProductIngredient.product_id],
        lazy="selectin",
    )
