from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship

from app.huter_app.core.database import Base


class PartyMaster(Base):
    __tablename__ = "party_master"

    party_id = Column(String, primary_key=True, index=True)
    party_code = Column(String, nullable=False)
    party_name = Column(String, nullable=False)
    party_type = Column(String, nullable=False)
    customer_type = Column(String, nullable=True)
    contact_person = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    city = Column(String, nullable=True)
    territory_id = Column(String, nullable=True)
    assigned_hunter_id = Column(String, nullable=True)
    source = Column(String, nullable=True)
    stage = Column(String, nullable=True)
    credit_limit = Column(Float, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    manual_override = Column(Boolean, default=False)
    email = Column(String, nullable=True)
    address = Column(String, nullable=True)
    converted_to_customer_id = Column(String, nullable=True)
    priority = Column(String, nullable=True)
    interest_category = Column(String, nullable=True)
    area = Column(String, nullable=True)
    state = Column(String, nullable=True)
    gst_number = Column(String, nullable=True)
    assigned_manager_id = Column(String, nullable=True)
    first_activity_at = Column(DateTime, nullable=True)
    last_activity_at = Column(DateTime, nullable=True)
    converted_at = Column(DateTime, nullable=True)
    converted_customer_id = Column(String, nullable=True)
    converted_order_id = Column(String, nullable=True)
    lost_reason = Column(String, nullable=True)
    created_by = Column(String, nullable=True)



class PartyAssignment(Base):
    __tablename__ = "party_assignment"

    assignment_id = Column(String, primary_key=True, index=True)
    party_id = Column(String, ForeignKey("party_master.party_id"), nullable=False, index=True)
    hunter_id = Column(String, nullable=False)
    manager_id = Column(String, nullable=True)
    territory_id = Column(String, nullable=True)
    role_type = Column(String, nullable=True)
    assigned_from = Column(DateTime, nullable=True)
    assigned_to = Column(DateTime, nullable=True)
    is_current = Column(Boolean, default=True)
    reason = Column(String, nullable=True)
    reassigned_by = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)