from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text

from ..core.database import Base


class DiscountRule(Base):
    __tablename__ = "discount_rules"
    __table_args__ = {"schema": "public"}

    rule_id = Column(Integer, primary_key=True)
    rule_name = Column(String(100), nullable=True)
    scope_type = Column(String(30), nullable=True)
    scope_reference_id = Column(String(50), nullable=True)
    max_discount_pct = Column(Numeric, nullable=True)
    approval_threshold_pct = Column(Numeric, nullable=True)
    min_margin_pct = Column(Numeric, nullable=True)
    effective_from = Column(Date, nullable=True)
    effective_to = Column(Date, nullable=True)
    priority = Column(Integer, nullable=True)
    created_by = Column(String(20), nullable=True)
    status = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)


class DiscountException(Base):
    __tablename__ = "discount_exceptions"
    __table_args__ = {"schema": "public"}

    exception_id = Column(Integer, primary_key=True)
    so_id = Column(String(30), ForeignKey("public.sales_order.so_id"), nullable=True)
    sol_id = Column(String(40), ForeignKey("public.sales_order_line.sol_id"), nullable=True)
    rule_id = Column(Integer, ForeignKey("public.discount_rules.rule_id"), nullable=True)
    standard_price = Column(Numeric, nullable=True)
    requested_price = Column(Numeric, nullable=True)
    requested_discount_pct = Column(Numeric, nullable=True)
    allowed_discount_pct = Column(Numeric, nullable=True)
    variance_pct = Column(Numeric, nullable=True)
    requested_by = Column(String(20), nullable=True)
    reason = Column(Text, nullable=True)
    customer_context = Column(Text, nullable=True)
    status = Column(String(20), nullable=True)
    decided_by = Column(String(20), nullable=True)
    approved_discount_pct = Column(Numeric, nullable=True)
    decision_remarks = Column(Text, nullable=True)
    decided_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=True)
