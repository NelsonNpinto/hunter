from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base

# Re-exported so that auth.py import `from .models.users import Hunter, Manager, User` keeps working
from app.stakc_loic_manager.models.manager import Manager  # noqa: F401
from app.stakc_loic_manager.models.hunter import Hunter   # noqa: F401


class User(Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "public"}

    user_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    username = Column(String(100), unique=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True)
    phone = Column(String(20))
    password_hash = Column(String(255))
    user_role = Column(String(20), nullable=False, index=True)
    linked_entity_id = Column(String(20))
    status = Column(Boolean)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

