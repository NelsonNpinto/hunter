from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel

from app.stakc_loic_manager.schemas.party_schemas import AssignmentHistoryItem


# ---------------------------------------------------------------------------
# Sub-items for customer detail
# ---------------------------------------------------------------------------

class CustomerOrderItem(BaseModel):
    so_id: str
    order_date: Optional[date] = None
    status: Optional[str] = None
    total_amount: Optional[float] = None
    order_type: Optional[str] = None
    submitted_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class CustomerInvoiceItem(BaseModel):
    sinv_id: str
    invoice_date: Optional[date] = None
    total_invoice_value: Optional[float] = None
    payment_status: Optional[str] = None
    amount_received: Optional[float] = None
    balance_due: Optional[float] = None

    model_config = {"from_attributes": True}


class CustomerPartyInfo(BaseModel):
    party_id: str
    stage: Optional[str] = None
    last_activity_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    lost_reason: Optional[str] = None
    source: Optional[str] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# List response
# ---------------------------------------------------------------------------

class CustomerListResponse(BaseModel):
    customer_id: str
    customer_code: Optional[str] = None
    customer_name: Optional[str] = None
    customer_type: Optional[str] = None
    price_tier: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    gst_number: Optional[str] = None
    credit_limit: Optional[float] = None
    credit_days: Optional[int] = None
    outstanding_balance: Optional[float] = None
    status: Optional[str] = None
    territory_id: Optional[str] = None
    territory_name: Optional[str] = None    # joined
    assigned_hunter_id: Optional[str] = None
    hunter_name: Optional[str] = None       # joined

    model_config = {"from_attributes": True}


class PaginatedCustomerResponse(BaseModel):
    items: List[CustomerListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Detail response
# ---------------------------------------------------------------------------

class CustomerDetailResponse(CustomerListResponse):
    contact_person: Optional[str] = None
    margin_pct: Optional[float] = None
    source: Optional[str] = None
    stage: Optional[str] = None
    party_id: Optional[str] = None
    manual_override: Optional[bool] = None
    orders: List[CustomerOrderItem] = []
    invoices: List[CustomerInvoiceItem] = []
    party: Optional[CustomerPartyInfo] = None
    assignment_history: List[AssignmentHistoryItem] = []
