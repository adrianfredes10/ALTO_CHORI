import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models.user import User

from seed_users import SEED_USERS


def update_passwords() -> None:
    db = SessionLocal()
    try:
        updated = 0
        for entry in SEED_USERS:
            user = db.query(User).filter(User.email == entry["email"]).first()
            if user is None:
                print(f"  · Usuario no encontrado: {entry['email']}")
                continue
            user.password_hash = hash_password(entry["password"])
            updated += 1
            print(f"  OK Contrasena actualizada: {entry['email']}")

        db.commit()
        print(f"\nListo: {updated} usuario(s) actualizado(s).")
    except Exception as e:
        db.rollback()
        print(f"Error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    update_passwords()
