from datetime import date, datetime

from sqlalchemy import Column, Date, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class SalesOrder(Base):
    """Maps to: sales_order"""
    __tablename__ = "sales_order"
    __table_args__ = {"schema": "sales_mgr"}

    so_id: Mapped[str] = mapped_column(String, primary_key=True)
    order_date = Column(Date)
    customer_id = Column(String)
    order_type = Column(String)
    status = Column(String)  # DRAFT|SUBMITTED|PENDING_APPROVAL|APPROVED|REJECTED|REWORK
    total_amount = Column(Float)
    hunter_id = Column(String)
    manager_id = Column(String)
    territory_id = Column(String)
    party_id = Column(String)
    submitted_at = Column(DateTime)
    approved_at = Column(DateTime)
    rejected_at = Column(DateTime)
    decided_by = Column(String)
    rejection_reason = Column(String)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SalesOrderLine(Base):
    """Maps to: sales_order_line"""
    __tablename__ = "sales_order_line"
    __table_args__ = {"schema": "sales_mgr"}

    sol_id: Mapped[str] = mapped_column(String, primary_key=True)
    so_id = Column(String)
    variant_sku = Column(String)
    product_id = Column(String)
    quantity = Column(Integer)
    assign_vendor = Column(String)
    item_status = Column(String)


class SalesOrderLineGold(Base):
    """Maps to: sales_order_line_gold — one row per sol_id"""
    __tablename__ = "sales_order_line_gold"
    __table_args__ = {"schema": "sales_mgr"}

    sol_id: Mapped[str] = mapped_column(String, primary_key=True)
    gold_kt = Column(String)              # e.g. "18KT", "22KT"
    gold_rate_per_gm = Column(Float)
    metal_weight_per_unit = Column(Float)
    finding_per_unit = Column(Float)
    gross_weight_per_unit = Column(Float)
    gold_amount_per_unit = Column(Float)
    gold_colour = Column(String)
    gross_weight = Column(Float)          # total gross weight (not per_unit)


class SalesOrderLineDiamond(Base):
    """Maps to: sales_order_line_diamond — composite PK (sol_id, diamond_line_no)"""
    __tablename__ = "sales_order_line_diamond"
    __table_args__ = {"schema": "sales_mgr"}

    sol_id: Mapped[str] = mapped_column(String, primary_key=True)
    diamond_line_no: Mapped[int] = mapped_column(Integer, primary_key=True)
    pieces_per_unit = Column(Integer)
    carats_per_unit = Column(Float)
    diamond_amount_per_unit = Column(Float)
    diamond_id = Column(String)
    pointer = Column(String)
    rate_per_carat = Column(Float)
    shape = Column(String)
    quality = Column(String)
    size_mm = Column(String)


class SalesOrderLinePricing(Base):
    """Maps to: sales_order_line_pricing — one row per sol_id"""
    __tablename__ = "sales_order_line_pricing"
    __table_args__ = {"schema": "sales_mgr"}

    sol_id: Mapped[str] = mapped_column(String, primary_key=True)
    variant_sku = Column(String)
    product_id = Column(String)
    quantity = Column(Integer)
    gold_amount_per_unit = Column(Float)
    making_charges_per_unit = Column(Float)
    diamond_amount_per_unit = Column(Float)
    base_price_per_unit = Column(Float)
    margin_pct = Column(Float)
    final_amount = Column(Float)
    line_total = Column(Float)
    selling_price_per_unit = Column(Float)


class SalesOrderPayments(Base):
    """Maps to: sales_order_payments — one row per so_id"""
    __tablename__ = "sales_order_payments"
    __table_args__ = {"schema": "sales_mgr"}

    so_id: Mapped[str] = mapped_column(String, primary_key=True)
    payment_status = Column(String)
    payment_paid_amount = Column(Float)
    payment_due_amount = Column(Float)
    payment_method = Column(String)
    credit_days = Column(Integer)
    credit_due_date = Column(Date)
