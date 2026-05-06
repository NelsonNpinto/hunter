from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.huter_app.core.database import Base


class SalesOrder(Base):
    __tablename__ = "sales_order"

    soId = Column("so_id", String, primary_key=True, index=True)
    customerId = Column("customer_id", String, nullable=False)
    orderDate = Column("order_date", DateTime, nullable=False)
    orderType = Column("order_type", String, nullable=False)
    totalAmount = Column("total_amount", Float, nullable=False)

    status = Column(String, nullable=True)

    hunterId = Column("hunter_id", String, nullable=False)
    partyId = Column("party_id", String, nullable=True)
    territoryId = Column("territory_id", String, nullable=True)
    visitId = Column("visit_id", String, nullable=True)
    managerId = Column("manager_id", String, nullable=True)

    submittedAt = Column("submitted_at", DateTime, nullable=True)
    approvedAt = Column("approved_at", DateTime, nullable=True)
    rejectedAt = Column("rejected_at", DateTime, nullable=True)
    decidedBy = Column("decided_by", String, nullable=True)
    rejectionReason = Column("rejection_reason", String, nullable=True)

    updated_at = Column(DateTime, nullable=True)

    lines = relationship(
        "SalesOrderLine",
        back_populates="sales_order",
        cascade="all, delete-orphan",
    )

    payments = relationship(
        "SalesOrderPayments",
        back_populates="sales_order",
        cascade="all, delete-orphan",
        uselist=False,
    )


class SalesOrderLine(Base):
    __tablename__ = "sales_order_line"

    solId = Column("sol_id", String, primary_key=True, index=True)
    soId = Column("so_id", String, ForeignKey("sales_order.so_id"), nullable=False, index=True)

    variantSku = Column("variant_sku", String, nullable=True)
    productId = Column("product_id", String, nullable=True)
    quantity = Column(Integer, nullable=True)

    assignedVendorId = Column("assign_vendor", String, nullable=True)
    itemStatus = Column("item_status", String, nullable=True)

    sales_order = relationship("SalesOrder", back_populates="lines")

    diamonds = relationship(
        "SalesOrderLineDiamond",
        back_populates="order_line",
        cascade="all, delete-orphan",
    )

    gold = relationship(
        "SalesOrderLineGold",
        back_populates="order_line",
        cascade="all, delete-orphan",
        uselist=False,
    )

    pricing = relationship(
        "SalesOrderLinePricing",
        back_populates="order_line",
        cascade="all, delete-orphan",
        uselist=False,
    )


class SalesOrderLineDiamond(Base):
    __tablename__ = "sales_order_line_diamond"

    solId = Column(
        "sol_id",
        String,
        ForeignKey("sales_order_line.sol_id"),
        primary_key=True,
        index=True,
    )

    diamondLineNo = Column("diamond_line_no", Integer, primary_key=True)
    piecesPerUnit = Column("pieces_per_unit", Integer, nullable=True)
    caratsPerUnit = Column("carats_per_unit", Float, nullable=True)
    diamondAmountPerUnit = Column("diamond_amount_per_unit", Float, nullable=True)
    diamondId = Column("diamond_id", Integer, nullable=True)
    pointer = Column(Float, nullable=True)
    ratePerCarat = Column("rate_per_carat", Float, nullable=True)
    shape = Column("shape", String, nullable=True)
    quality = Column("quality", String, nullable=True)
    sizeMm = Column("size_mm", Float, nullable=True)

    created_at = Column("created_at", DateTime, nullable=True)
    updated_at = Column("updated_at", DateTime, nullable=True)

    order_line = relationship("SalesOrderLine", back_populates="diamonds")


class SalesOrderLineGold(Base):
    __tablename__ = "sales_order_line_gold"

    solId = Column(
        "sol_id",
        String,
        ForeignKey("sales_order_line.sol_id"),
        primary_key=True,
        index=True,
    )

    goldKt = Column("gold_kt", String, nullable=True)
    goldRatePerGm = Column("gold_rate_per_gm", Float, nullable=True)
    metalWeightPerUnit = Column("metal_weight_per_unit", Float, nullable=True)
    findingPerUnit = Column("finding_per_unit", Float, nullable=True)
    grossWeightPerUnit = Column("gross_weight_per_unit", Float, nullable=True)
    goldAmountPerUnit = Column("gold_amount_per_unit", Float, nullable=True)
    goldColour = Column("gold_colour", String, nullable=True)
    grossWeight = Column("gross_weight", Float, nullable=True)

    order_line = relationship("SalesOrderLine", back_populates="gold")


class SalesOrderLinePricing(Base):
    __tablename__ = "sales_order_line_pricing"

    solId = Column(
        "sol_id",
        String,
        ForeignKey("sales_order_line.sol_id"),
        primary_key=True,
        index=True,
    )

    variantSku = Column("variant_sku", String, nullable=True)
    productId = Column("product_id", String, nullable=True)
    quantity = Column(Integer, nullable=True)

    goldAmountPerUnit = Column("gold_amount_per_unit", Float, nullable=True)
    makingChargesPerUnit = Column("making_charges_per_unit", Float, nullable=True)
    diamondAmountPerUnit = Column("diamond_amount_per_unit", Float, nullable=True)
    basePricePerUnit = Column("base_price_per_unit", Float, nullable=True)
    marginPct = Column("margin_pct", Float, nullable=True)
    finalAmount = Column("final_amount", Float, nullable=True)
    lineTotal = Column("line_total", Float, nullable=True)
    sellingPricePerUnit = Column("selling_price_per_unit", Float, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    order_line = relationship("SalesOrderLine", back_populates="pricing")


class SalesOrderPayments(Base):
    __tablename__ = "sales_order_payments"

    soId = Column("so_id", String, ForeignKey("sales_order.so_id"), primary_key=True, index=True)

    paymentStatus = Column("payment_status", String, nullable=True)
    paymentDueAmount = Column("payment_due_amount", Float, nullable=True)
    paymentMethod = Column("payment_method", String, nullable=True)
    creditDays = Column("credit_days", Integer, nullable=True)
    creditDueDate = Column("credit_due_date", DateTime, nullable=True)

    cancellationCancelled = Column("cancellation_cancelled", Boolean, nullable=True)
    cancellationRefundAmount = Column("cancellation_refund_amount", Float, nullable=True)
    cancellationRefundStatus = Column("cancellation_refund_status", String, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    sales_order = relationship("SalesOrder", back_populates="payments")
