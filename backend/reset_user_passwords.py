from app.huter_app.core.database import SessionLocal
from app.huter_app.core.security import hash_password
from app.huter_app.models.users import User


def reset_all_user_passwords(default_password: str) -> int:
    db = SessionLocal()
    try:
        new_hash = hash_password(default_password)
        updated = db.query(User).update({User.password_hash: new_hash}, synchronize_session=False)
        db.commit()
        return int(updated or 0)
    finally:
        db.close()


if __name__ == "__main__":
    DEFAULT_PASSWORD = "Universe@8282"
    count = reset_all_user_passwords(DEFAULT_PASSWORD)
    print(f"Updated password_hash for {count} users.")
