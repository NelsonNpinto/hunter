from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Manager(Base):
    __tablename__ = "managers"
    __table_args__ = {"schema": "sales_mgr"}

    manager_id: Mapped[str] = mapped_column(String, primary_key=True)
    manager_name = Column(String)
    region = Column(String)
    approval_limit = Column(Float)
    discount_cap_pct = Column(Float)
    phone = Column(String)
    email = Column(String)
    status = Column(Boolean)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
