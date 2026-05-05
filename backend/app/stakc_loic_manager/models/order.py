from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text

from ..core.database import Base


class SalesOrder(Base):
    __tablename__ = "sales_order"
    __table_args__ = {"schema": "public"}

    so_id = Column(String(20), primary_key=True)
    order_date = Column(Date, nullable=False)
    customer_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=False)
    order_type = Column(String(50))
    status = Column(String(20), default="DRAFT")
    total_amount = Column(Numeric(14, 2))
    updated_at = Column(DateTime)
    party_id = Column(String(20), ForeignKey("public.party_master.party_id"), nullable=True)
    hunter_id = Column(String(20), ForeignKey("public.hunters.hunter_id"), nullable=True)
    territory_id = Column(String(20), ForeignKey("public.territories.territory_id"), nullable=True)
    visit_id = Column(String(20), nullable=True)
    manager_id = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    submitted_at = Column(DateTime)
    approved_at = Column(DateTime)
    rejected_at = Column(DateTime)
    decided_by = Column(String(20), ForeignKey("public.managers.manager_id"), nullable=True)
    rejection_reason = Column(Text)


class SalesOrderLine(Base):
    __tablename__ = "sales_order_line"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(30), primary_key=True)
    so_id = Column(String(20), ForeignKey("public.sales_order.so_id"), nullable=False)
    variant_sku = Column(String(100), ForeignKey("public.product_variant.variant_sku"), nullable=False)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    assign_vendor = Column(String(20))
    item_status = Column(String(20), default="OPEN")


class SalesOrderLineGold(Base):
    __tablename__ = "sales_order_line_gold"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(30), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    gold_kt = Column(String(20))
    gold_rate_per_gm = Column(Numeric(12, 4))
    metal_weight_per_unit = Column(Numeric(12, 3))
    finding_per_unit = Column(Numeric(12, 3))
    gross_weight_per_unit = Column(Numeric(12, 3))
    gold_amount_per_unit = Column(Numeric(14, 2))
    gold_colour = Column(String(30))
    gross_weight = Column(Numeric)


class SalesOrderLineDiamond(Base):
    __tablename__ = "sales_order_line_diamond"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(30), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    diamond_line_no = Column(Integer, primary_key=True)
    pieces_per_unit = Column(Integer)
    carats_per_unit = Column(Numeric(12, 4))
    diamond_amount_per_unit = Column(Numeric(14, 2))
    diamond_id = Column(Integer)
    pointer = Column(Numeric(12, 4))
    rate_per_carat = Column(Numeric(14, 2))
    shape = Column(String(50))
    quality = Column(String(50))
    size_mm = Column(Numeric(12, 3))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class SalesOrderLinePricing(Base):
    __tablename__ = "sales_order_line_pricing"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(30), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    variant_sku = Column(String(100), nullable=False)
    product_id = Column(String(30), nullable=False)
    quantity = Column(Integer, nullable=False)
    gold_amount_per_unit = Column(Numeric(14, 2))
    making_charges_per_unit = Column(Numeric(14, 2))
    diamond_amount_per_unit = Column(Numeric(14, 2))
    base_price_per_unit = Column(Numeric(14, 2))
    margin_pct = Column(Numeric(7, 2))
    final_amount = Column(Numeric(14, 2))
    line_total = Column(Numeric(14, 2))
    selling_price_per_unit = Column(Numeric(14, 2))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class OrderApproval(Base):
    __tablename__ = "order_approvals"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    so_id = Column(String(20), ForeignKey("public.sales_order.so_id"), nullable=False)
    approval_type = Column(String(50))
    action = Column(String(50))
    requested_by = Column(String(20))
    approver_id = Column(String(20))
    order_total = Column(Numeric(14, 2))
    max_discount_pct = Column(Numeric(6, 2))
    approver_limit = Column(Numeric(14, 2))
    decision_reason = Column(Text)
    remarks = Column(Text)
    decided_at = Column(DateTime)
    created_at = Column(DateTime)
