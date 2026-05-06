from pydantic import BaseModel
from datetime import datetime
from typing import Optional


# =========================
# Sales Order Create Schemas
# =========================

class SalesOrderCreate(BaseModel):
    customerId: str
    orderDate: datetime
    orderType: str
    totalAmount: float
    status: Optional[str] = None
    manager_status: Optional[str] = None
    hunterId: str
    partyId: Optional[str] = None
    territoryId: Optional[str] = None
    visitId: Optional[str] = None
    managerId: Optional[str] = None
    submittedAt: Optional[datetime] = None
    approvedAt: Optional[datetime] = None
    rejectedAt: Optional[datetime] = None
    decidedBy: Optional[str] = None
    rejectionReason: Optional[str] = None
    updated_at: Optional[datetime] = None


class SalesOrderLineCreate(BaseModel):
    variantSku: str | None = None
    productId: str | None = None
    quantity: int | None = None
    assignedVendorId: Optional[str] = None
    itemStatus: Optional[str] = None


class SalesOrderLineDiamondCreate(BaseModel):
    diamondLineNo: int | None = None
    piecesPerUnit: int | None = None
    caratsPerUnit: float | None = None
    diamondAmountPerUnit: float | None = None
    diamondId: str | None = None
    pointer: float | None = None
    ratePerCarat: float | None = None
    shape: str | None = None
    quality: str | None = None
    sizeMm: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderLineGoldCreate(BaseModel):
    goldKt: str | None = None
    goldRatePerGm: float | None = None
    metalWeightPerUnit: float | None = None
    findingPerUnit: float | None = None
    grossWeightPerUnit: float | None = None
    goldAmountPerUnit: float | None = None
    goldColour: str | None = None
    grossWeight: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderLinePricingCreate(BaseModel):
    variantSku: str | None = None
    productId: str | None = None
    priceComponent: str | None = None
    quantity: int | None = None
    goldAmountPerUnit: float | None = None
    makingChargesPerUnit: float | None = None
    diamondAmountPerUnit: float | None = None
    basePricePerUnit: float | None = None
    marginPct: float | None = None
    finalAmount: float | None = None
    lineTotal: float | None = None
    sellingPricePerUnit: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderPaymentsCreate(BaseModel):
    paymentStatus: str | None = None
    paymentDueAmount: float | None = None
    paymentMethod: str | None = None
    creditDays: int | None = None
    creditDueDate: Optional[datetime] = None
    cancellationCancelled: bool | None = None
    cancellationRefundAmount: float | None = None
    cancellationRefundStatus: str | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ===========================
# Sales Order Response Schemas
# ===========================

class SalesOrderResponse(BaseModel):
    soId: str
    customerId: str
    orderDate: datetime
    orderType: str
    totalAmount: float
    status: Optional[str] = None
    manager_status: Optional[str] = None
    hunterId: str
    partyId: Optional[str] = None
    territoryId: Optional[str] = None
    visitId: Optional[str] = None
    managerId: Optional[str] = None
    submittedAt: Optional[datetime] = None
    approvedAt: Optional[datetime] = None
    rejectedAt: Optional[datetime] = None
    decidedBy: Optional[str] = None
    rejectionReason: Optional[str] = None
    updated_at: Optional[datetime] = None


class SalesOrderLineResponse(BaseModel):
    solId: str
    soId: str
    variantSku: str | None = None
    productId: str | None = None
    quantity: int | None = None
    assignedVendorId: Optional[str] = None
    itemStatus: Optional[str] = None


class SalesOrderLineDiamondResponse(BaseModel):
    solId: str
    diamondLineNo: int | None = None
    piecesPerUnit: int | None = None
    caratsPerUnit: float | None = None
    diamondAmountPerUnit: float | None = None
    diamondId: str | None = None
    pointer: float | None = None
    ratePerCarat: float | None = None
    shape: str | None = None
    quality: str | None = None
    sizeMm: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderLineGoldResponse(BaseModel):
    solId: str
    goldKt: str | None = None
    goldRatePerGm: float | None = None
    metalWeightPerUnit: float | None = None
    findingPerUnit: float | None = None
    grossWeightPerUnit: float | None = None
    goldAmountPerUnit: float | None = None
    goldColour: str | None = None
    grossWeight: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderLinePricingResponse(BaseModel):
    solId: str
    variantSku: str | None = None
    productId: str | None = None
    priceComponent: str | None = None
    quantity: int | None = None
    goldAmountPerUnit: float | None = None
    makingChargesPerUnit: float | None = None
    diamondAmountPerUnit: float | None = None
    basePricePerUnit: float | None = None
    marginPct: float | None = None
    finalAmount: float | None = None
    lineTotal: float | None = None
    sellingPricePerUnit: float | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SalesOrderPaymentsResponse(BaseModel):
    soId: str
    paymentStatus: str | None = None
    paymentDueAmount: float | None = None
    paymentMethod: str | None = None
    creditDays: int | None = None
    creditDueDate: Optional[datetime] = None
    cancellationCancelled: bool | None = None
    cancellationRefundAmount: float | None = None
    cancellationRefundStatus: str | None = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None