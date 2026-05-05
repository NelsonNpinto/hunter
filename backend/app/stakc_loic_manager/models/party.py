from datetime import datetime

from sqlalchemy import BigInteger, Boolean, Column, Date, DateTime, ForeignKey, Numeric, String, Text

from ..core.database import Base


class PartyMaster(Base):
    __tablename__ = "party_master"
    __table_args__ = {"schema": "public"}

    party_id = Column(String(20), primary_key=True)
    party_code = Column(String(50))
    party_name = Column(String(200), nullable=False)
    party_type = Column(String(20), nullable=False)
    customer_type = Column(String(50))
    contact_person = Column(String(100))
    phone = Column(String(20))
    city = Column(String(100))
    territory_id = Column(String(20), ForeignKey("public.territories.territory_id"), nullable=True)
    assigned_hunter_id = Column(String(20), ForeignKey("public.hunters.hunter_id"), nullable=True)
    source = Column(String(50))
    stage = Column(String(50))
    credit_limit = Column(Numeric(14, 2))
    status = Column(String(20))
    lat = Column(Numeric(10, 7))
    lng = Column(Numeric(10, 7))
    manual_override = Column(Boolean)
    email = Column(String(150))
    address = Column(Text)
    converted_to_customer_id = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    priority = Column(String(20))
    interest_category = Column(String(100))
    area = Column(String(100))
    state = Column(String(100))
    gst_number = Column(String(20))
    assigned_manager_id = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    first_activity_at = Column(DateTime)
    last_activity_at = Column(DateTime)
    converted_at = Column(DateTime)
    converted_customer_id = Column(String(20))
    converted_order_id = Column(String(20))
    lost_reason = Column(Text)
    created_by = Column(String(100))


class PartyAssignment(Base):
    __tablename__ = "party_assignment"
    __table_args__ = {"schema": "public"}

    assignment_id = Column(String(20), primary_key=True)
    party_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=False)
    hunter_id = Column(String(20), ForeignKey("public.hunters.hunter_id"), nullable=True)
    manager_id = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    territory_id = Column(String(20), ForeignKey("public.territories.territory_id"), nullable=True)
    role_type = Column(String(50))
    assigned_from = Column(Date)
    assigned_to = Column(Date)
    is_current = Column(Boolean, default=True)
    reason = Column(Text)
    reassigned_by = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class PartyStageHistory(Base):
    __tablename__ = "party_stage_history"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    party_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=False)
    from_stage = Column(String(50))
    to_stage = Column(String(50), nullable=False)
    changed_by = Column(String(20))
    changed_by_role = Column(String(50))
    transitioned_at = Column(DateTime, default=datetime.utcnow)
