from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class ActivityLog(Base):
    """Maps to: activity_log — SERIAL PK, insert-only audit trail"""
    __tablename__ = "activity_log"
    __table_args__ = {"schema": "sales_mgr"}

    activity_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    entity_type = Column(String)           # PARTY | ORDER | HUNTER | TERRITORY | etc.
    entity_id = Column(String)
    action = Column(String)                # ASSIGNED | STAGE_CHANGED | APPROVED | etc.
    actor_id = Column(String)
    actor_role = Column(String)
    actor_name = Column(String)
    old_value = Column(Text)
    new_value = Column(Text)
    field_changed = Column(String)
    note = Column(Text)
    related_entity_type = Column(String)
    related_entity_id = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)


class PartyStageHistory(Base):
    """Maps to: party_stage_history — SERIAL PK"""
    __tablename__ = "party_stage_history"
    __table_args__ = {"schema": "sales_mgr"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    party_id = Column(String)
    from_stage = Column(String)
    to_stage = Column(String)
    changed_by = Column(String)
    changed_by_role = Column(String)
    transitioned_at = Column(DateTime, default=datetime.utcnow)


class OrderApproval(Base):
    """Maps to: order_approvals — SERIAL PK"""
    __tablename__ = "order_approvals"
    __table_args__ = {"schema": "sales_mgr"}

    approval_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    so_id = Column(String)
    approval_type = Column(String)
    action = Column(String)                # APPROVED | REJECTED | REWORK_REQUESTED
    requested_by = Column(String)
    approver_id = Column(String)
    order_total = Column(Float)
    max_discount_pct = Column(Float)
    approver_limit = Column(Float)
    decision_reason = Column(String)
    remarks = Column(String)
    decided_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)


class ManagerNote(Base):
    """Maps to: manager_notes — SERIAL PK"""
    __tablename__ = "manager_notes"
    __table_args__ = {"schema": "sales_mgr"}

    note_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    entity_type = Column(String)           # PARTY | ORDER | HUNTER | etc.
    entity_id = Column(String)
    note_type = Column(String)
    note_text = Column(Text)
    is_private = Column(Boolean, default=False)
    created_by = Column(String)
    created_by_name = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
