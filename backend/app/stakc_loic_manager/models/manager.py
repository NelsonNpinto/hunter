from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Manager(Base):
    __tablename__ = "managers"
    __table_args__ = {"schema": "public"}

    manager_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    manager_name = Column(String(100), nullable=False)
    region = Column(String(50), nullable=True)
    approval_limit = Column(Numeric(15, 2), nullable=True)
    discount_cap_pct = Column(Numeric(5, 2), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    status = Column(Boolean, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
