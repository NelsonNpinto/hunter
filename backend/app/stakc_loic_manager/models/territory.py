from datetime import datetime

from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class Territory(Base):
    __tablename__ = "territories"
    __table_args__ = {"schema": "public"}

    territory_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name = Column(String(100), nullable=False)
    city = Column(String(50))
    region = Column(String(50))
    manager_id = Column(String(20))
    primary_hunter = Column(String(20))    # hunter_id of primary assigned hunter
    secondary_hunter = Column(String(20))  # hunter_id of secondary assigned hunter
    total_stores = Column(Integer)
    status = Column(String(20))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
