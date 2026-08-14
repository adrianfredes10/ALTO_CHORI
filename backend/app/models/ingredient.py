import uuid
from datetime import datetime

from sqlalchemy import Numeric, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Ingredient(Base):
    __tablename__ = "ingredients"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    stock: Mapped[float] = mapped_column(Numeric(10, 3), nullable=False, default=0)
    unit: Mapped[str] = mapped_column(String(50), nullable=False)
    minimum_stock: Mapped[float] = mapped_column(Numeric(10, 3), nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now(), nullable=False)

    @property
    def is_critical(self) -> bool:
        return float(self.stock) <= float(self.minimum_stock)
