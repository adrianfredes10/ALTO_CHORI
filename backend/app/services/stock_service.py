import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient


def get_all_ingredients(db: Session) -> list[Ingredient]:
    return db.query(Ingredient).order_by(Ingredient.name).all()


def get_critical_ingredients(db: Session) -> list[Ingredient]:
    ingredients = db.query(Ingredient).all()
    return [i for i in ingredients if i.is_critical]


def update_stock(db: Session, ingredient_id: str, new_stock: float) -> Ingredient:
    ingredient = (
        db.query(Ingredient).filter(Ingredient.id == uuid.UUID(str(ingredient_id))).first()
    )
    if not ingredient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Ingrediente no encontrado"
        )
    ingredient.stock = new_stock
    db.commit()
    db.refresh(ingredient)
    return ingredient


def create_ingredient(db: Session, name: str, stock: float, unit: str, minimum_stock: float) -> Ingredient:
    existing = db.query(Ingredient).filter(Ingredient.name == name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Ya existe un ingrediente con ese nombre"
        )
    ingredient = Ingredient(name=name, stock=stock, unit=unit, minimum_stock=minimum_stock)
    db.add(ingredient)
    db.commit()
    db.refresh(ingredient)
    return ingredient


def update_ingredient(
    db: Session, ingredient_id: str, name: str | None, unit: str | None, minimum_stock: float | None
) -> Ingredient:
    ingredient = (
        db.query(Ingredient).filter(Ingredient.id == uuid.UUID(str(ingredient_id))).first()
    )
    if not ingredient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Ingrediente no encontrado"
        )
    if name is not None:
        ingredient.name = name
    if unit is not None:
        ingredient.unit = unit
    if minimum_stock is not None:
        ingredient.minimum_stock = minimum_stock
    db.commit()
    db.refresh(ingredient)
    return ingredient
