from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship

from app.huter_app.core.database import Base


class SalesOrder(Base):
    __tablename__ = "sales_orders"

    soId = Column(String, primary_key=True, index=True)
    customerId = Column(String, nullable=False)
    orderDate = Column(DateTime, nullable=False)
    orderType = Column(String, nullable=False)
    totalAmount = Column(Float, nullable=False)

    status = Column(String, nullable=True)
    manager_status = Column(String, nullable=True)

    hunterId = Column(String, nullable=False)
    partyId = Column(String, nullable=True)
    territoryId = Column(String, nullable=True)
    visitId = Column(String, nullable=True)
    managerId = Column(String, nullable=True)

    submittedAt = Column(DateTime, nullable=True)
    approvedAt = Column(DateTime, nullable=True)
    rejectedAt = Column(DateTime, nullable=True)
    decidedBy = Column(String, nullable=True)
    rejectionReason = Column(String, nullable=True)

    updated_at = Column(DateTime, nullable=True)

    lines = relationship(
        "SalesOrderLine",
        back_populates="sales_order",
        cascade="all, delete-orphan"
    )

    payments = relationship(
        "SalesOrderPayments",
        back_populates="sales_order",
        cascade="all, delete-orphan",
        uselist=False
    )


class SalesOrderLine(Base):
    __tablename__ = "sales_order_lines"

    solId = Column(String, primary_key=True, index=True)
    soId = Column(String, ForeignKey("sales_orders.soId"), nullable=False, index=True)

    variantSku = Column(String, nullable=True)
    productId = Column(String, nullable=True)
    quantity = Column(Integer, nullable=True)

    assignedVendorId = Column(String, nullable=True)
    itemStatus = Column(String, nullable=True)

    sales_order = relationship(
        "SalesOrder",
        back_populates="lines"
    )

    diamonds = relationship(
        "SalesOrderLineDiamond",
        back_populates="order_line",
        cascade="all, delete-orphan"
    )

    gold = relationship(
        "SalesOrderLineGold",
        back_populates="order_line",
        cascade="all, delete-orphan",
        uselist=False
    )

    pricing = relationship(
        "SalesOrderLinePricing",
        back_populates="order_line",
        cascade="all, delete-orphan",
        uselist=False
    )


class SalesOrderLineDiamond(Base):
    __tablename__ = "sales_order_line_diamonds"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    solId = Column(
        String,
        ForeignKey("sales_order_lines.solId"),
        nullable=False,
        index=True
    )

    diamondLineNo = Column(Integer, nullable=True)
    piecesPerUnit = Column(Integer, nullable=True)
    caratsPerUnit = Column(Float, nullable=True)
    diamondAmountPerUnit = Column(Float, nullable=True)
    diamondId = Column(String, nullable=True)
    pointer = Column(Float, nullable=True)
    ratePerCarat = Column(Float, nullable=True)
    shape = Column(String, nullable=True)
    quality = Column(String, nullable=True)
    sizeMm = Column(Float, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    order_line = relationship(
        "SalesOrderLine",
        back_populates="diamonds"
    )


class SalesOrderLineGold(Base):
    __tablename__ = "sales_order_line_gold"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    solId = Column(
        String,
        ForeignKey("sales_order_lines.solId"),
        nullable=False,
        index=True
    )

    goldKt = Column(String, nullable=True)
    goldRatePerGm = Column(Float, nullable=True)
    metalWeightPerUnit = Column(Float, nullable=True)
    findingPerUnit = Column(Float, nullable=True)
    grossWeightPerUnit = Column(Float, nullable=True)
    goldAmountPerUnit = Column(Float, nullable=True)
    goldColour = Column(String, nullable=True)
    grossWeight = Column(Float, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    order_line = relationship(
        "SalesOrderLine",
        back_populates="gold"
    )


class SalesOrderLinePricing(Base):
    __tablename__ = "sales_order_line_pricing"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    solId = Column(
        String,
        ForeignKey("sales_order_lines.solId"),
        nullable=False,
        index=True
    )

    variantSku = Column(String, nullable=True)
    productId = Column(String, nullable=True)
    priceComponent = Column(String, nullable=True)
    quantity = Column(Integer, nullable=True)

    goldAmountPerUnit = Column(Float, nullable=True)
    makingChargesPerUnit = Column(Float, nullable=True)
    diamondAmountPerUnit = Column(Float, nullable=True)
    basePricePerUnit = Column(Float, nullable=True)
    marginPct = Column(Float, nullable=True)
    finalAmount = Column(Float, nullable=True)
    lineTotal = Column(Float, nullable=True)
    sellingPricePerUnit = Column(Float, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    order_line = relationship(
        "SalesOrderLine",
        back_populates="pricing"
    )


class SalesOrderPayments(Base):
    __tablename__ = "sales_order_payments"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    soId = Column(String, ForeignKey("sales_orders.soId"), nullable=False, index=True)

    paymentStatus = Column(String, nullable=True)
    paymentDueAmount = Column(Float, nullable=True)
    paymentMethod = Column(String, nullable=True)
    creditDays = Column(Integer, nullable=True)
    creditDueDate = Column(DateTime, nullable=True)

    cancellationCancelled = Column(Boolean, nullable=True)
    cancellationRefundAmount = Column(Float, nullable=True)
    cancellationRefundStatus = Column(String, nullable=True)

    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)

    sales_order = relationship(
        "SalesOrder",
        back_populates="payments"
    )