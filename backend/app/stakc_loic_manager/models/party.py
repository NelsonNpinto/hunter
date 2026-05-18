from datetime import datetime

from sqlalchemy import Integer, Column, Date, DateTime, ForeignKey, Numeric, String, Text

from ..core.database import Base


class PartyMaster(Base):
    __tablename__ = "party_master"
    __table_args__ = {"schema": "public"}

    party_id = Column(String(20), primary_key=True)
    party_code = Column(String(20))
    party_name = Column(String(200), nullable=False)
    party_type = Column(String(30))
    customer_type = Column(String(30))
    contact_person = Column(String(100))
    phone = Column(String(20))
    city = Column(String(50))
    territory_id = Column(String(20), ForeignKey("public.territories.territory_id"), nullable=True)
    assigned_hunter_id = Column(String(20), ForeignKey("public.hunters.hunter_id"), nullable=True)
    source = Column(String(50))
    stage = Column(String(50))
    credit_limit = Column(Numeric)
    status = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    priority = Column(String(20))
    interest_category = Column(Text)
    email = Column(String(100))
    address = Column(Text)
    area = Column(String(100))
    state = Column(String(50))
    gst_number = Column(String(20))
    assigned_manager_id = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    first_activity_at = Column(DateTime)
    last_activity_at = Column(DateTime)
    converted_at = Column(DateTime)
    converted_customer_id = Column(String(20))
    converted_order_id = Column(String(30))
    lost_reason = Column(Text)
    created_by = Column(String(20))
    lat = Column(Numeric)
    lng = Column(Numeric)


class PartyAssignment(Base):
    __tablename__ = "party_assignment"
    __table_args__ = {"schema": "public"}

    assignment_id = Column(String(20), primary_key=True)
    party_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=True)
    hunter_id = Column(String(20), ForeignKey("public.hunters.hunter_id"), nullable=True)
    manager_id = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    territory_id = Column(String(20), ForeignKey("public.territories.territory_id"), nullable=True)
    role_type = Column(String(20))
    assigned_from = Column(Date)
    assigned_to = Column(Date)
    is_current = Column(String(5))
    reason = Column(Text)
    reassigned_by = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class PartyStageHistory(Base):
    __tablename__ = "party_stage_history"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    party_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=True)
    from_stage = Column(String(50))
    to_stage = Column(String(50))
    changed_by = Column(String(20))
    changed_by_role = Column(String(20))
    transitioned_at = Column(DateTime)
