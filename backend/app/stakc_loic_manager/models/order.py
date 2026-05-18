from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String, Text

from ..core.database import Base


class SalesOrder(Base):
    __tablename__ = "sales_order"
    __table_args__ = {"schema": "public"}

    so_id = Column(String(50), primary_key=True)
    customer_id = Column(String(50), ForeignKey("public.party_master.party_id"), nullable=True)
    order_date = Column(DateTime, nullable=True)
    order_type = Column(String(50))
    total_amount = Column(Numeric)
    status = Column(String(50))
    updated_at = Column(DateTime)
    party_id = Column(String(50), ForeignKey("public.party_master.party_id"), nullable=True)
    hunter_id = Column(String(50), ForeignKey("public.hunters.hunter_id"), nullable=True)
    territory_id = Column(String(50), ForeignKey("public.territories.territory_id"), nullable=True)
    manager_id = Column(String(50), ForeignKey("public.managers.manager_id"), nullable=True)
    submitted_at = Column(DateTime)
    approved_at = Column(DateTime)
    rejected_at = Column(DateTime)
    decided_by = Column(String(100), nullable=True)
    rejection_reason = Column(Text)


class SalesOrderLine(Base):
    __tablename__ = "sales_order_line"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(100), primary_key=True)
    so_id = Column(String(50), ForeignKey("public.sales_order.so_id"), nullable=True)
    variant_sku = Column(String(100), ForeignKey("public.product_variant.variant_sku"), nullable=True)
    product_id = Column(String(50), ForeignKey("public.product_master.product_id"), nullable=True)
    quantity = Column(Integer, nullable=True)
    assign_vendor = Column(String(50))
    item_status = Column(String(50))
    vendor_assignment_method = Column(String(50))
    discount_id = Column(Integer)


class SalesOrderLineGold(Base):
    __tablename__ = "sales_order_line_gold"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(100), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    gold_kt = Column(String(20))
    gold_colour = Column(String(50))
    gold_rate_per_gm = Column(Numeric)
    gross_weight = Column(Numeric)
    metal_weight_per_unit = Column(Numeric)
    finding_per_unit = Column(Numeric)
    total_gold_weight_per_unit = Column(Numeric)
    gold_amount_per_unit = Column(Numeric)
    updated_at = Column(DateTime)


class SalesOrderLineDiamond(Base):
    __tablename__ = "sales_order_line_diamond"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(100), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    diamond_line_no = Column(Integer, primary_key=True)
    diamond_id = Column(Integer)
    size_mm = Column(Numeric)
    shape = Column(String(50))
    quality = Column(String(50))
    pointer = Column(Numeric)
    pieces_per_unit = Column(Integer)
    carats_per_unit = Column(Numeric)
    rate_per_carat = Column(Numeric)
    diamond_amount_per_unit = Column(Numeric)
    updated_at = Column(DateTime)


class SalesOrderLinePricing(Base):
    __tablename__ = "sales_order_line_pricing"
    __table_args__ = {"schema": "public"}

    sol_id = Column(String(100), ForeignKey("public.sales_order_line.sol_id"), primary_key=True)
    variant_sku = Column(String(100), nullable=True)
    product_id = Column(String(50), nullable=True)
    quantity = Column(Integer, nullable=True)
    gold_amount_per_unit = Column(Numeric)
    making_charges_per_unit = Column(Numeric)
    diamond_amount_per_unit = Column(Numeric)
    base_price_per_unit = Column(Numeric)
    margin_pct = Column(Numeric)
    final_amount = Column(Numeric)
    line_total = Column(Numeric)
    selling_price_per_unit = Column(Numeric)
    updated_at = Column(DateTime, nullable=True)


class OrderApproval(Base):
    __tablename__ = "order_approvals"
    __table_args__ = {"schema": "public"}

    approval_id = Column(Integer, primary_key=True, autoincrement=True)
    so_id = Column(String(30), ForeignKey("public.sales_order.so_id"), nullable=True)
    approval_type = Column(String(30))
    action = Column(String(20))
    requested_by = Column(String(20))
    approver_id = Column(String(20))
    order_total = Column(Numeric)
    max_discount_pct = Column(Numeric)
    approver_limit = Column(Numeric)
    decision_reason = Column(Text)
    remarks = Column(Text)
    decided_at = Column(DateTime)
    created_at = Column(DateTime)
