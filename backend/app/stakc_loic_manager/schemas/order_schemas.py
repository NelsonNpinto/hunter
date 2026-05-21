from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Nested detail schemas for order line items
# ---------------------------------------------------------------------------

class GoldDetail(BaseModel):
    gold_kt: Optional[str] = None
    gold_rate_per_gm: Optional[float] = None
    gross_weight: Optional[float] = None
    metal_weight_per_unit: Optional[float] = None
    finding_per_unit: Optional[float] = None
    total_gold_weight_per_unit: Optional[float] = None
    gold_amount_per_unit: Optional[float] = None
    gold_colour: Optional[str] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class DiamondDetail(BaseModel):
    sol_id: Optional[str] = None
    diamond_line_no: int
    diamond_id: Optional[int] = None
    size_mm: Optional[float] = None
    shape: Optional[str] = None
    quality: Optional[str] = None
    pointer: Optional[float] = None
    pieces_per_unit: Optional[int] = None
    carats_per_unit: Optional[float] = None
    rate_per_carat: Optional[float] = None
    diamond_amount_per_unit: Optional[float] = None
    updated_at: Optional[datetime] = None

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


class DiscountDetail(BaseModel):
    exception_id: int
    rule_id: Optional[int] = None
    rule_name: Optional[str] = None
    requested_discount_pct: Optional[float] = None
    allowed_discount_pct: Optional[float] = None
    approved_discount_pct: Optional[float] = None
    reason: Optional[str] = None
    decided_by: Optional[str] = None
    status: Optional[str] = None

    model_config = {"from_attributes": True}


class OrderLineItem(BaseModel):
    sol_id: str
    so_id: Optional[str] = None
    variant_sku: Optional[str] = None
    product_id: Optional[str] = None
    product_name: Optional[str] = None    # joined from product_master
    design_code: Optional[str] = None
    quantity: Optional[int] = None
    assign_vendor: Optional[str] = None
    item_status: Optional[str] = None
    vendor_assignment_method: Optional[str] = None
    discount_id: Optional[int] = None
    order_status: Optional[str] = None
    discount: Optional[DiscountDetail] = None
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


class HunterInfo(BaseModel):
    hunter_id: Optional[str] = None
    name: Optional[str] = None
    region: Optional[str] = None


class ApprovalTrailItem(BaseModel):
    approval_id: int
    so_id: Optional[str] = None
    approval_type: Optional[str] = None
    action: Optional[str] = None
    requested_by: Optional[str] = None
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None   # joined from managers
    remarks: Optional[str] = None
    decision_reason: Optional[str] = None
    order_total: Optional[float] = None
    max_discount_pct: Optional[float] = None
    approver_limit: Optional[float] = None
    decided_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# List response — used in order tables and dashboard widgets
# ---------------------------------------------------------------------------

class OrderListResponse(BaseModel):
    so_id: str
    order_date: Optional[datetime] = None
    customer_id: Optional[str] = None
    party_id: Optional[str] = None
    hunter_id: Optional[str] = None
    manager_id: Optional[str] = None
    customer_name: Optional[str] = None   # joined from party_master
    hunter_name: Optional[str] = None     # joined from hunters
    order_type: Optional[str] = None
    status: Optional[str] = None
    total_amount: Optional[float] = None
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    rejected_at: Optional[datetime] = None
    decided_by: Optional[str] = None
    rejection_reason: Optional[str] = None
    territory_name: Optional[str] = None  # joined from territories


# ---------------------------------------------------------------------------
# Detail response — full order with nested line items
# ---------------------------------------------------------------------------

class OrderDetailResponse(OrderListResponse):
    customer: Optional[CustomerInfo] = None
    hunter: Optional[HunterInfo] = None
    line_items: List[OrderLineItem] = []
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
