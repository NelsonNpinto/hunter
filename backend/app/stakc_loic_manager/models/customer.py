from sqlalchemy import Column, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class CustomerMaster(Base):
    __tablename__ = "customer_master"
    __table_args__ = {"schema": "public"}

    customer_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    customer_code = Column(String(20), nullable=True)
    customer_name = Column(String(100), nullable=True)
    customer_type = Column(String(30), nullable=True)
    price_tier = Column(String(20), nullable=True)
    margin_pct = Column(Numeric, nullable=True)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(50), nullable=True)
    gst_number = Column(String(20), nullable=True)
    pan_number = Column(String(20), nullable=True)
    credit_limit = Column(Numeric, nullable=True)
    credit_days = Column(Integer, nullable=True)
    outstanding_balance = Column(Numeric, nullable=True)
    status = Column(String(20), nullable=True)
    lat = Column(Numeric, nullable=True)
    lng = Column(Numeric, nullable=True)
