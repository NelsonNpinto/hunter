from datetime import datetime

from sqlalchemy import Column, Date, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class DiscountRule(Base):
    """Maps to: discount_rules — SERIAL PK"""
    __tablename__ = "discount_rules"
    __table_args__ = {"schema": "sales_mgr"}

    rule_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    rule_name = Column(String)
    scope_type = Column(String)            # GLOBAL | TERRITORY | HUNTER | CUSTOMER | PRODUCT
    scope_reference_id = Column(String)   # ID of the scoped entity (nullable for GLOBAL)
    max_discount_pct = Column(Float)
    approval_threshold_pct = Column(Float)
    min_margin_pct = Column(Float)
    effective_from = Column(Date)
    effective_to = Column(Date)
    priority = Column(Integer)
    created_by = Column(String)
    status = Column(String, default="ACTIVE")   # ACTIVE | INACTIVE
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DiscountException(Base):
    """Maps to: discount_exceptions — SERIAL PK"""
    __tablename__ = "discount_exceptions"
    __table_args__ = {"schema": "sales_mgr"}

    exception_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    so_id = Column(String)
    sol_id = Column(String)
    rule_id = Column(Integer)
    standard_price = Column(Float)
    requested_price = Column(Float)
    requested_discount_pct = Column(Float)
    allowed_discount_pct = Column(Float)
    variance_pct = Column(Float)
    requested_by = Column(String)
    reason = Column(String)
    customer_context = Column(String)
    status = Column(String, default="PENDING")   # PENDING | APPROVED | REJECTED | APPROVED_REDUCED
    decided_by = Column(String)
    approved_discount_pct = Column(Float)
    decision_remarks = Column(String)
    decided_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
