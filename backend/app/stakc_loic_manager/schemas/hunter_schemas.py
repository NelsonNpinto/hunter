from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator

from app.stakc_loic_manager.schemas.party_schemas import ActivityLogItem, NoteItem


# ---------------------------------------------------------------------------
# List response
# ---------------------------------------------------------------------------

class HunterListResponse(BaseModel):
    hunter_id: str
    name: Optional[str] = None
    region: Optional[str] = None
    primary_city: Optional[str] = None
    specialization: Optional[str] = None
    capacity: Optional[int] = None
    current_lead_count: Optional[int] = None
    current_order_count: Optional[int] = None
    load_pct: Optional[float] = None
    availability_status: Optional[str] = None
    status: Optional[bool] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    join_date: Optional[date] = None
    manager_id: Optional[str] = None

    model_config = {"from_attributes": True}


class PaginatedHunterResponse(BaseModel):
    items: List[HunterListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Sub-items for detail view
# ---------------------------------------------------------------------------

class AssignedLeadItem(BaseModel):
    party_id: str
    party_name: Optional[str] = None
    stage: Optional[str] = None
    priority: Optional[str] = None
    city: Optional[str] = None
    last_activity_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AssignedTerritoryItem(BaseModel):
    territory_id: str
    name: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None
    role: str = "primary"   # 'primary' | 'secondary'

    model_config = {"from_attributes": True}


class HunterRecentOrderItem(BaseModel):
    so_id: str
    order_date: Optional[date] = None
    status: Optional[str] = None
    total_amount: Optional[float] = None
    order_type: Optional[str] = None
    submitted_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class HunterRecentVisitItem(BaseModel):
    visit_id: str
    visit_date: Optional[date] = None
    visit_type: Optional[str] = None
    outcome: Optional[str] = None
    party_id: Optional[str] = None
    remarks: Optional[str] = None

    model_config = {"from_attributes": True}


class HunterPerformanceStats(BaseModel):
    total_leads: int = 0
    converted: int = 0
    lost: int = 0
    stale_lead_count: int = 0
    conversion_rate: float = 0.0
    total_order_value: float = 0.0
    orders_submitted: int = 0
    orders_approved: int = 0
    orders_rejected: int = 0
    avg_order_value: float = 0.0
    total_visits: int = 0


# ---------------------------------------------------------------------------
# Detail response
# ---------------------------------------------------------------------------

class HunterDetailResponse(HunterListResponse):
    assigned_leads: List[AssignedLeadItem] = []
    assigned_territories: List[AssignedTerritoryItem] = []
    recent_orders: List[HunterRecentOrderItem] = []
    recent_visits: List[HunterRecentVisitItem] = []
    activity_log: List[ActivityLogItem] = []
    notes: List[NoteItem] = []
    performance: Optional[HunterPerformanceStats] = None


# ---------------------------------------------------------------------------
# Request body
# ---------------------------------------------------------------------------

VALID_AVAILABILITY = {"AVAILABLE", "ON_FIELD", "ON_LEAVE", "INACTIVE"}


class UpdateAvailabilityRequest(BaseModel):
    availability_status: str

    @field_validator("availability_status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in VALID_AVAILABILITY:
            raise ValueError(
                f"availability_status must be one of: {', '.join(sorted(VALID_AVAILABILITY))}"
            )
        return v
