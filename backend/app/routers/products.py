import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.ingredient import Ingredient
from app.models.product import Product, ProductIngredient
from app.models.user import User
from app.permissions.rbac import admin_only, all_roles
from app.schemas.builders import build_product
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate
from app.utils.units import is_countable_unit
from app.websocket.manager import emit_products_refresh

router = APIRouter(prefix="/products", tags=["products"])


def _resolved_extra_price(db: Session, ingredient_id, extra_price: float | None) -> float:
    ingredient = db.query(Ingredient).filter(Ingredient.id == ingredient_id).first()
    unit = ingredient.unit if ingredient else None
    if not is_countable_unit(unit):
        return 0.0
    return float(extra_price or 0)


@router.get("", response_model=list[ProductOut])
def list_active_products(db: Session = Depends(get_db), _: User = Depends(all_roles)):
    products = db.query(Product).filter(Product.active.is_(True)).order_by(Product.name).all()
    return [build_product(p) for p in products]


@router.get("/all", response_model=list[ProductOut])
def list_all_products(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    products = db.query(Product).order_by(Product.name).all()
    return [build_product(p) for p in products]


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    product = Product(
        name=payload.name,
        category=payload.category,
        subcategory=payload.subcategory,
        price=payload.price,
    )
    db.add(product)
    db.flush()

    for ing in payload.ingredients:
        db.add(
            ProductIngredient(
                product_id=product.id,
                ingredient_id=ing.ingredient_id,
                quantity=ing.quantity,
                extra_price=_resolved_extra_price(db, ing.ingredient_id, ing.extra_price),
            )
        )

    db.commit()
    db.refresh(product)
    await emit_products_refresh()
    return build_product(product)


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: uuid.UUID,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado")

    if payload.name is not None:
        product.name = payload.name
    if payload.category is not None:
        product.category = payload.category
    if payload.subcategory is not None:
        product.subcategory = payload.subcategory
    if payload.price is not None:
        product.price = payload.price
    if payload.active is not None:
        product.active = payload.active

    if payload.ingredients is not None:
        db.query(ProductIngredient).filter(
            ProductIngredient.product_id == product_id
        ).delete()
        for ing in payload.ingredients:
            db.add(
                ProductIngredient(
                    product_id=product.id,
                    ingredient_id=ing.ingredient_id,
                    quantity=ing.quantity,
                    extra_price=_resolved_extra_price(db, ing.ingredient_id, ing.extra_price),
                )
            )

    db.commit()
    db.refresh(product)
    await emit_products_refresh()
    return build_product(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado")
    product.active = False
    db.commit()
    await emit_products_refresh()
