from datetime import date, datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Hunter(Base):
    __tablename__ = "hunters"
    __table_args__ = {"schema": "public"}

    hunter_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name = Column(String(100), nullable=False)
    manager_id = Column(String(20), nullable=True)
    region = Column(String(50), nullable=True)
    specialization = Column(String(100), nullable=True)
    capacity = Column(Integer, nullable=True)
    cur_leads = Column(Integer, nullable=True)
    load_pct = Column(Numeric(5, 2), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    join_date = Column(Date, nullable=True)
    status = Column(Boolean, nullable=True)
    primary_city = Column(String(50), nullable=True)
    availability_status = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
