from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Nested detail schemas for order line items
# ---------------------------------------------------------------------------

class GoldDetail(BaseModel):
    gold_kt: Optional[str] = None
    gold_rate_per_gm: Optional[float] = None
    metal_weight_per_unit: Optional[float] = None
    finding_per_unit: Optional[float] = None
    gross_weight_per_unit: Optional[float] = None
    gold_amount_per_unit: Optional[float] = None
    gold_colour: Optional[str] = None
    gross_weight: Optional[float] = None

    model_config = {"from_attributes": True}


class DiamondDetail(BaseModel):
    diamond_line_no: int
    pieces_per_unit: Optional[int] = None
    carats_per_unit: Optional[float] = None
    diamond_amount_per_unit: Optional[float] = None
    diamond_id: Optional[str] = None
    pointer: Optional[str] = None
    rate_per_carat: Optional[float] = None
    shape: Optional[str] = None
    quality: Optional[str] = None
    size_mm: Optional[str] = None

    model_config = {"from_attributes": True}


class PricingDetail(BaseModel):
    gold_amount_per_unit: Optional[float] = None
    making_charges_per_unit: Optional[float] = None
    diamond_amount_per_unit: Optional[float] = None
    base_price_per_unit: Optional[float] = None
    margin_pct: Optional[float] = None
    selling_price_per_unit: Optional[float] = None
    final_amount: Optional[float] = None
    line_total: Optional[float] = None

    model_config = {"from_attributes": True}


class OrderLineItem(BaseModel):
    sol_id: str
    variant_sku: Optional[str] = None
    product_id: Optional[str] = None
    product_name: Optional[str] = None    # joined from product_master
    design_code: Optional[str] = None
    quantity: Optional[int] = None
    item_status: Optional[str] = None
    gold: Optional[GoldDetail] = None
    diamonds: List[DiamondDetail] = []
    pricing: Optional[PricingDetail] = None


# ---------------------------------------------------------------------------
# Customer / Hunter / Payment info (nested inside OrderDetailResponse)
# ---------------------------------------------------------------------------

class CustomerInfo(BaseModel):
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    city: Optional[str] = None
    gst_number: Optional[str] = None
    credit_status: Optional[str] = None   # payment_status from sales_order_payments


class HunterInfo(BaseModel):
    hunter_id: Optional[str] = None
    name: Optional[str] = None
    region: Optional[str] = None


class PaymentInfo(BaseModel):
    payment_status: Optional[str] = None
    payment_paid_amount: Optional[float] = None
    payment_due_amount: Optional[float] = None
    payment_method: Optional[str] = None
    credit_days: Optional[int] = None
    credit_due_date: Optional[date] = None

    model_config = {"from_attributes": True}


class ApprovalTrailItem(BaseModel):
    approval_id: int
    action: Optional[str] = None
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None   # joined from managers
    remarks: Optional[str] = None
    decision_reason: Optional[str] = None
    order_total: Optional[float] = None
    approver_limit: Optional[float] = None
    decided_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# List response — used in order tables and dashboard widgets
# ---------------------------------------------------------------------------

class OrderListResponse(BaseModel):
    so_id: str
    order_date: Optional[date] = None
    customer_name: Optional[str] = None   # joined from party_master
    hunter_name: Optional[str] = None     # joined from hunters
    order_type: Optional[str] = None
    status: Optional[str] = None
    total_amount: Optional[float] = None
    submitted_at: Optional[datetime] = None
    territory_name: Optional[str] = None  # joined from territories


# ---------------------------------------------------------------------------
# Detail response — full order with nested line items
# ---------------------------------------------------------------------------

class OrderDetailResponse(OrderListResponse):
    customer: Optional[CustomerInfo] = None
    hunter: Optional[HunterInfo] = None
    line_items: List[OrderLineItem] = []
    payment: Optional[PaymentInfo] = None
    approval_trail: List[ApprovalTrailItem] = []
    total_gold_weight: float = 0.0
    total_diamond_carats: float = 0.0
    grand_total: float = 0.0


# ---------------------------------------------------------------------------
# Paginated list wrapper
# ---------------------------------------------------------------------------

class PaginatedOrderResponse(BaseModel):
    items: List[OrderListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Request bodies
# ---------------------------------------------------------------------------

class OrderApproveRequest(BaseModel):
    remarks: Optional[str] = None


class OrderRejectRequest(BaseModel):
    remarks: str
    rejection_reason: str


class OrderReworkRequest(BaseModel):
    remarks: str
