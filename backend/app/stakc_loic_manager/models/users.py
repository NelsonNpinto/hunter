from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base

# Re-exported so that auth.py import `from .models.users import Hunter, Manager, User` keeps working
from app.stakc_loic_manager.models.manager import Manager  # noqa: F401
from app.stakc_loic_manager.models.hunter import Hunter   # noqa: F401


class User(Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "sales_mgr"}

    user_id: Mapped[str] = mapped_column(String, primary_key=True)
    username = Column(String, unique=True, index=True)
    full_name = Column(String)
    email = Column(String, unique=True, index=True)
    phone = Column(String)
    password_hash = Column(String)
    user_type = Column(String)
    user_role = Column(String, index=True)
    linked_entity_id = Column(String)
    can_create_order = Column(Boolean, default=False)
    can_approve_order = Column(Boolean, default=False)
    can_create_lead = Column(Boolean, default=False)
    can_assign = Column(Boolean, default=False)
    status = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

