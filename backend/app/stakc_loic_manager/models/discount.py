from datetime import datetime

from sqlalchemy import BigInteger, Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text

from ..core.database import Base


class DiscountRule(Base):
    __tablename__ = "discount_rules"
    __table_args__ = {"schema": "public"}

    rule_id = Column("id", BigInteger, primary_key=True, autoincrement=True)
    rule_name = Column(String(100), nullable=False)
    scope_type = Column(String(50))
    scope_reference_id = Column(String(20))
    max_discount_pct = Column(Numeric(6, 2))
    approval_threshold_pct = Column(Numeric(6, 2))
    min_margin_pct = Column(Numeric(6, 2))
    effective_from = Column(Date)
    effective_to = Column(Date)
    priority = Column(Integer)
    created_by = Column(String(20))
    status = Column(String(20), default="ACTIVE")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class DiscountException(Base):
    __tablename__ = "discount_exceptions"
    __table_args__ = {"schema": "public"}

    exception_id = Column("id", BigInteger, primary_key=True, autoincrement=True)
    so_id = Column(String(20), ForeignKey("public.sales_order.so_id"), nullable=False)
    sol_id = Column(String(30), ForeignKey("public.sales_order_line.sol_id"))
    rule_id = Column(BigInteger, ForeignKey("public.discount_rules.id"))
    standard_price = Column(Numeric(14, 2))
    requested_price = Column(Numeric(14, 2))
    requested_discount_pct = Column(Numeric(6, 2))
    allowed_discount_pct = Column(Numeric(6, 2))
    variance_pct = Column(Numeric(6, 2))
    requested_by = Column(String(20))
    reason = Column(Text)
    customer_context = Column(Text)
    status = Column(String(20), default="PENDING")
    decided_by = Column(String(20))
    approved_discount_pct = Column(Numeric(6, 2))
    decision_remarks = Column(Text)
    decided_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
