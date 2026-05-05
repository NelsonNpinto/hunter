from sqlalchemy.orm import Session

from .database import get_db
from ..api.v1.auth import get_current_user
from ..models.hunter import Hunter
from ..models.users import User


def get_manager_id(current_user: User, db: Session | None = None) -> str | None:
    role = (current_user.user_role or current_user.user_type or "").strip().lower()

    if "manager" in role:
        return current_user.linked_entity_id or current_user.user_id

    if "hunter" in role:
        if db is not None and current_user.linked_entity_id:
            hunter = (
                db.query(Hunter)
                .filter(Hunter.hunter_id == current_user.linked_entity_id)
                .first()
            )
            if hunter and hunter.manager_id:
                return hunter.manager_id
        return None

    return current_user.linked_entity_id or current_user.user_id


__all__ = ["get_db", "get_current_user", "get_manager_id"]
