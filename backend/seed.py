"""
Seed inicial: ingredientes, productos y usuarios.
Ejecutar desde /backend:  python seed.py
"""
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models.ingredient import Ingredient
from app.models.product import Product, ProductIngredient
from app.models.user import Role, User

from seed_users import SEED_USERS


def seed():
    db = SessionLocal()
    try:
        # --- Ingredientes ---
        chorizo = Ingredient(name="Chorizo", stock=50, unit="unidad", minimum_stock=10)
        pan = Ingredient(name="Pan", stock=50, unit="unidad", minimum_stock=10)
        chimichurri = Ingredient(name="Chimichurri", stock=2000, unit="gramo", minimum_stock=500)
        cebolla = Ingredient(name="Cebolla", stock=30, unit="unidad", minimum_stock=5)
        coca = Ingredient(name="Coca Cola", stock=30, unit="unidad", minimum_stock=5)

        db.add_all([chorizo, pan, chimichurri, cebolla, coca])
        db.flush()

        # --- Productos ---
        choripan = Product(name="Choripán Clásico", price=2500)
        completo = Product(name="Completo", price=3200)
        bebida = Product(name="Bebida", price=800)

        db.add_all([choripan, completo, bebida])
        db.flush()

        # Relaciones producto-ingrediente
        db.add_all([
            ProductIngredient(product_id=choripan.id, ingredient_id=chorizo.id, quantity=1),
            ProductIngredient(product_id=choripan.id, ingredient_id=pan.id, quantity=1),
            ProductIngredient(product_id=choripan.id, ingredient_id=chimichurri.id, quantity=50),

            ProductIngredient(product_id=completo.id, ingredient_id=chorizo.id, quantity=1),
            ProductIngredient(product_id=completo.id, ingredient_id=pan.id, quantity=1),
            ProductIngredient(product_id=completo.id, ingredient_id=chimichurri.id, quantity=50),
            ProductIngredient(product_id=completo.id, ingredient_id=cebolla.id, quantity=0.5),

            ProductIngredient(product_id=bebida.id, ingredient_id=coca.id, quantity=1),
        ])

        # --- Usuarios ---
        db.add_all([
            User(
                name=entry["name"],
                email=entry["email"],
                password_hash=hash_password(entry["password"]),
                role=entry["role"],
            )
            for entry in SEED_USERS
        ])

        db.commit()
        print("✓ Seed completado: 5 ingredientes, 3 productos, 3 usuarios.")
    except Exception as e:
        db.rollback()
        print(f"✗ Error en seed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
