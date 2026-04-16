from datetime import datetime

from sqlalchemy import Column, DateTime, Float, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class PartyMaster(Base):
    __tablename__ = "party_master"
    __table_args__ = {"schema": "sales_mgr"}

    party_id: Mapped[str] = mapped_column(String, primary_key=True)
    party_code = Column(String)
    party_name = Column(String)
    party_type = Column(String)
    customer_type = Column(String)
    contact_person = Column(String)
    phone = Column(String)
    city = Column(String)
    territory_id = Column(String)
    assigned_hunter_id = Column(String)
    source = Column(String)
    stage = Column(String)  # UNASSIGNED|ASSIGNED|CONTACTED|MEETING_SCHEDULED|PROPOSAL_SENT|NEGOTIATION|CONVERTED|LOST
    credit_limit = Column(Float)
    status = Column(String)          # VARCHAR — not Boolean
    priority = Column(String)
    interest_category = Column(String)
    email = Column(String)
    address = Column(String)
    area = Column(String)
    state = Column(String)
    gst_number = Column(String)
    assigned_manager_id = Column(String)
    estimated_order_value = Column(Float)
    first_activity_at = Column(DateTime)
    last_activity_at = Column(DateTime)
    converted_at = Column(DateTime)
    converted_customer_id = Column(String)
    converted_order_id = Column(String)
    lost_reason = Column(String)
    created_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
