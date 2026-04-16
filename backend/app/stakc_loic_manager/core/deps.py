"""
Shared FastAPI dependencies for all manager-facing routers.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.config import settings
from app.stakc_loic_manager.models.users import User

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    """Decode JWT, load and return the current User row."""
    try:
        token = credentials.credentials
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        user_id: str | None = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    return user


def get_manager_id(user: User) -> str | None:
    """Return linked_entity_id (manager_id) if the user is a manager, else None (ADMIN sees all)."""
    role = (user.user_role or "").strip().lower()
    if "manager" in role:
        return user.linked_entity_id
    return None  # ADMIN or other roles — no scope restriction
