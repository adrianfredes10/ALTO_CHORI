from pathlib import Path

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.database.base import Base
from app.database.session import SessionLocal, engine
from app.models.ingredient import Ingredient
from app.models.product import Product, ProductIngredient
from app.models.user import User


def _load_seed_users():
    try:
        from app.desktop.credentials import SEED_USERS

        return SEED_USERS
    except ImportError:
        pass

    try:
        from seed_users import SEED_USERS

        return SEED_USERS
    except ImportError:
        from app.models.user import Role

        return [
            {
                "name": "Admin",
                "email": "admin@altochori.com",
                "password": "cambiar-al-instalar",
                "role": Role.ADMIN,
            },
            {
                "name": "Cajero",
                "email": "caja@altochori.com",
                "password": "cambiar-al-instalar",
                "role": Role.CASHIER,
            },
            {
                "name": "Cocinero",
                "email": "cocina@altochori.com",
                "password": "cambiar-al-instalar",
                "role": Role.COOK,
            },
        ]


def _ensure_secret_key(data_dir: Path) -> None:
    if settings.SECRET_KEY:
        return

    config_file = data_dir / "desktop.json"
    if not config_file.exists():
        return


def _seed_initial_data() -> None:
    db = SessionLocal()
    try:
        has_users = db.scalar(select(User.id).limit(1))
        if has_users:
            return

        chorizo = Ingredient(name="Chorizo", stock=50, unit="unidad", minimum_stock=10)
        pan = Ingredient(name="Pan", stock=50, unit="unidad", minimum_stock=10)
        chimichurri = Ingredient(name="Chimichurri", stock=2000, unit="gramo", minimum_stock=500)
        cebolla = Ingredient(name="Cebolla", stock=30, unit="unidad", minimum_stock=5)
        coca = Ingredient(name="Coca Cola", stock=30, unit="unidad", minimum_stock=5)
        db.add_all([chorizo, pan, chimichurri, cebolla, coca])
        db.flush()

        choripan = Product(name="Choripán Clásico", price=2500)
        completo = Product(name="Completo", price=3200)
        bebida = Product(name="Bebida", price=800)
        db.add_all([choripan, completo, bebida])
        db.flush()

        db.add_all(
            [
                ProductIngredient(
                    product_id=choripan.id, ingredient_id=chorizo.id, quantity=1, extra_price=2000
                ),
                ProductIngredient(
                    product_id=choripan.id, ingredient_id=pan.id, quantity=1, extra_price=500
                ),
                ProductIngredient(
                    product_id=choripan.id, ingredient_id=chimichurri.id, quantity=50, extra_price=0
                ),
                ProductIngredient(
                    product_id=completo.id, ingredient_id=chorizo.id, quantity=1, extra_price=2000
                ),
                ProductIngredient(
                    product_id=completo.id, ingredient_id=pan.id, quantity=1, extra_price=500
                ),
                ProductIngredient(
                    product_id=completo.id, ingredient_id=chimichurri.id, quantity=50, extra_price=0
                ),
                ProductIngredient(
                    product_id=completo.id, ingredient_id=cebolla.id, quantity=0.5, extra_price=300
                ),
                ProductIngredient(
                    product_id=bebida.id, ingredient_id=coca.id, quantity=1, extra_price=800
                ),
            ]
        )

        for entry in _load_seed_users():
            db.add(
                User(
                    name=entry["name"],
                    email=entry["email"],
                    password_hash=hash_password(entry["password"]),
                    role=entry["role"],
                )
            )

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def _ensure_schema_patches() -> None:
    """Agrega columnas nuevas en DBs ya existentes (SQLite/desktop sin alembic)."""
    from sqlalchemy import inspect, text

    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if "product_ingredients" not in tables:
        return

    cols = {c["name"] for c in inspector.get_columns("product_ingredients")}
    if "extra_price" not in cols:
        with engine.begin() as conn:
            conn.execute(
                text(
                    "ALTER TABLE product_ingredients "
                    "ADD COLUMN extra_price NUMERIC(10, 2) NOT NULL DEFAULT 0"
                )
            )


def _ensure_active_admin() -> None:
    """Si no hay ningún admin activo, reactiva el primero que encuentre."""
    from app.models.user import Role

    db = SessionLocal()
    try:
        active_admin = db.scalar(
            select(User.id).where(User.role == Role.ADMIN, User.is_active.is_(True)).limit(1)
        )
        if active_admin:
            return

        admin = db.scalar(select(User).where(User.role == Role.ADMIN).limit(1))
        if admin is None:
            return
        admin.is_active = True
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def ensure_database() -> None:
    data_dir = settings.data_path
    data_dir.mkdir(parents=True, exist_ok=True)
    _ensure_secret_key(data_dir)

    import app.models.ingredient  # noqa: F401
    import app.models.order  # noqa: F401
    import app.models.product  # noqa: F401
    import app.models.user  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _ensure_schema_patches()
    _seed_initial_data()
    _ensure_active_admin()
