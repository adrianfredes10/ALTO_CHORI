"""
Funciones que convierten ORM objects a dicts response-ready.
Necesario porque algunos schemas tienen campos enriquecidos (ingredient_name,
product_name, unit) que vienen de relaciones SQLAlchemy joined.
"""
from app.models.ingredient import Ingredient
from app.models.order import Order, OrderItem, OrderItemModifier
from app.models.product import Product, ProductIngredient


def build_product_ingredient(pi: ProductIngredient) -> dict:
    ing: Ingredient = pi.ingredient
    return {
        "ingredient_id": pi.ingredient_id,
        "ingredient_name": ing.name if ing else "",
        "quantity": float(pi.quantity),
        "unit": ing.unit if ing else "",
        "stock": float(ing.stock) if ing else 0,
        "extra_price": float(getattr(pi, "extra_price", 0) or 0),
    }


def build_product(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "category": product.category,
        "subcategory": product.subcategory,
        "price": float(product.price),
        "active": product.active,
        "created_at": product.created_at,
        "ingredients": [build_product_ingredient(pi) for pi in product.ingredients],
    }


def build_modifier(mod: OrderItemModifier) -> dict:
    ing: Ingredient = mod.ingredient
    return {
        "id": mod.id,
        "ingredient_id": mod.ingredient_id,
        "ingredient_name": ing.name if ing else "",
        "action": mod.action,
    }


def build_order_item(item: OrderItem) -> dict:
    prod: Product = item.product
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": prod.name if prod else "",
        "quantity": item.quantity,
        "subtotal": float(item.subtotal),
        "modifiers": [build_modifier(m) for m in item.modifiers],
    }


def build_order(order: Order) -> dict:
    return {
        "id": order.id,
        "customer_name": order.customer_name,
        "order_type": order.order_type,
        "payment_method": order.payment_method,
        "status": order.status,
        "total": float(order.total),
        "created_date": order.created_date,
        "created_at": order.created_at,
        "items": [build_order_item(item) for item in order.items],
    }
