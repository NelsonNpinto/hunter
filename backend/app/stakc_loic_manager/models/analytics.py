from datetime import datetime

from sqlalchemy import Column, Date, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class PerformanceSnapshot(Base):
    """Maps to: performance_snapshots — SERIAL PK, read-only analytics store"""
    __tablename__ = "performance_snapshots"
    __table_args__ = {"schema": "sales_mgr"}

    snapshot_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    entity_type = Column(String)           # HUNTER | MANAGER | TERRITORY
    entity_id = Column(String)
    period_type = Column(String)           # DAILY | WEEKLY | MONTHLY
    period_start = Column(Date)
    period_end = Column(Date)
    # Lead metrics
    leads_assigned = Column(Integer)
    leads_converted = Column(Integer)
    leads_lost = Column(Integer)
    conversion_rate = Column(Float)
    # Order metrics
    orders_submitted = Column(Integer)
    orders_approved = Column(Integer)
    orders_rejected = Column(Integer)
    total_order_value = Column(Float)
    avg_order_value = Column(Float)
    # Visit metrics
    visit_count = Column(Integer)
    unique_parties_visited = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)


class SalesInvoice(Base):
    """Maps to: sales_invoices — read-only"""
    __tablename__ = "sales_invoices"
    __table_args__ = {"schema": "sales_mgr"}

    sinv_id: Mapped[str] = mapped_column(String, primary_key=True)
    so_id = Column(String)
    customer_id = Column(String)
    customer_name = Column(String)
    invoice_date = Column(Date)
    total_invoice_value = Column(Float)
    payment_status = Column(String)
    amount_received = Column(Float)
    balance_due = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SalesPayment(Base):
    """Maps to: sales_payments — read-only"""
    __tablename__ = "sales_payments"
    __table_args__ = {"schema": "sales_mgr"}

    receipt_id: Mapped[str] = mapped_column(String, primary_key=True)
    sinv_id = Column(String)
    payment_date = Column(Date)
    amount_received = Column(Float)
    payment_method = Column(String)
    remarks = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
