from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Territory(Base):
    __tablename__ = "territories"
    __table_args__ = {"schema": "sales_mgr"}

    territory_id: Mapped[str] = mapped_column(String, primary_key=True)
    name = Column(String)
    city = Column(String)
    region = Column(String)
    manager_id = Column(String)
    primary_hunter = Column(String)    # hunter_id of primary assigned hunter
    secondary_hunter = Column(String)  # hunter_id of secondary assigned hunter
    total_stores = Column(Integer)
    status = Column(String)
    customer_count = Column(Integer)
    active_lead_count = Column(Integer)
    latitude = Column(Float)
    longitude = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
