from datetime import datetime

from sqlalchemy import Column, Date, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class PartyAssignment(Base):
    __tablename__ = "party_assignment"
    __table_args__ = {"schema": "sales_mgr"}

    assignment_id: Mapped[str] = mapped_column(String, primary_key=True)  # format: ASG-XXXX
    party_id = Column(String)
    hunter_id = Column(String)
    manager_id = Column(String)
    territory_id = Column(String)
    role_type = Column(String)          # PRIMARY | SECONDARY
    assigned_from = Column(Date)
    assigned_to = Column(Date)
    is_current = Column(String(3))      # 'YES' or 'NO' — NOT Boolean per spec
    reason = Column(String)
    reassigned_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
