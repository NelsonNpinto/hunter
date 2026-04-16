from datetime import date, datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Hunter(Base):
    __tablename__ = "hunters"
    __table_args__ = {"schema": "sales_mgr"}

    hunter_id: Mapped[str] = mapped_column(String, primary_key=True)
    name = Column(String)
    manager_id = Column(String)
    region = Column(String)
    specialization = Column(String)
    capacity = Column(Integer)
    cur_leads = Column(Integer)
    load_pct = Column(Float)
    phone = Column(String)
    email = Column(String)
    join_date = Column(Date)
    status = Column(Boolean)
    primary_city = Column(String)
    current_lead_count = Column(Integer)
    current_order_count = Column(Integer)
    availability_status = Column(String)  # AVAILABLE | ON_FIELD | ON_LEAVE | INACTIVE
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
