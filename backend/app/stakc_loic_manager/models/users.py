from datetime import date, datetime
import enum

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.stakc_loic_manager.core.database import Base


class UserRole(str, enum.Enum):
    manager = "manager"
    hunter = "hunter"


class User(Base):
    __tablename__ = "users"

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


class Manager(Base):
    __tablename__ = "managers"

    manager_id: Mapped[str] = mapped_column(String, primary_key=True)
    manager_name = Column(String)
    region = Column(String)
    approval_limit = Column(Float)
    discount_cap_pct = Column(Float)
    phone = Column(String)
    email = Column(String)
    status = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    hunters = relationship("Hunter", back_populates="manager")


class Hunter(Base):
    __tablename__ = "hunters"

    hunter_id: Mapped[str] = mapped_column(String, primary_key=True)
    name = Column(String)
    manager_id = Column(String, ForeignKey("managers.manager_id"))
    region = Column(String)
    specialization = Column(String)
    capacity = Column(Integer)
    cur_leads = Column(Integer)
    load_pct = Column(Float)
    phone = Column(String)
    email = Column(String)
    join_date = Column(Date)
    status = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    manager = relationship("Manager", back_populates="hunters")
