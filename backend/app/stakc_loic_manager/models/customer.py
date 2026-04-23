from sqlalchemy import Boolean, Column, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class CustomerMaster(Base):
    __tablename__ = "customer_master"
    __table_args__ = {"schema": "sales_mgr"}

    customer_id: Mapped[str] = mapped_column(String, primary_key=True)
    customer_code = Column(String)
    customer_name = Column(String)
    customer_type = Column(String)
    price_tier = Column(String)
    margin_pct = Column(Float)
    contact_person = Column(String)
    phone = Column(String)
    email = Column(String)
    city = Column(String)
    gst_number = Column(String)
    credit_limit = Column(Float)
    credit_days = Column(Integer)
    outstanding_balance = Column(Float)
    status = Column(String)
    party_id = Column(String)
    party_type = Column(String)
    territory_id = Column(String)
    assigned_hunter_id = Column(String)
    source = Column(String)
    stage = Column(String)
    manual_override = Column(Boolean)
    latitude = Column(Float)
    longitude = Column(Float)
