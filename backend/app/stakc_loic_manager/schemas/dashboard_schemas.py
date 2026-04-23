from typing import List, Optional

from pydantic import BaseModel

from app.stakc_loic_manager.schemas.party_schemas import PartyListResponse, PipelineStageSummary
from app.stakc_loic_manager.schemas.order_schemas import OrderListResponse
from app.stakc_loic_manager.schemas.activity_schemas import ActivityLogResponse


# ---------------------------------------------------------------------------
# Hunter snapshot — lightweight hunter card for dashboard
# ---------------------------------------------------------------------------

class HunterSnapshotItem(BaseModel):
    hunter_id: str
    name: Optional[str] = None
    region: Optional[str] = None
    primary_city: Optional[str] = None
    current_lead_count: Optional[int] = None
    capacity: Optional[int] = None
    load_pct: Optional[float] = None
    availability_status: Optional[str] = None
    orders_this_month: int = 0


# ---------------------------------------------------------------------------
# Top-level dashboard stats response
# ---------------------------------------------------------------------------

class DashboardStatsResponse(BaseModel):
    # Lead KPIs
    total_leads: int = 0
    unassigned_leads: int = 0
    assigned_leads: int = 0
    converted_leads_month: int = 0
    stale_leads_count: int = 0

    # Hunter KPIs
    total_hunters: int = 0
    active_hunters: int = 0

    # Order KPIs
    pending_approvals: int = 0
    approved_orders_month: int = 0
    rejected_orders_month: int = 0
    pending_order_value: float = 0.0
    approved_order_value_month: float = 0.0

    rework_orders_month: int = 0

    # Widgets
    pipeline_summary: List[PipelineStageSummary] = []
    recent_pending_orders: List[OrderListResponse] = []
    hunter_snapshot: List[HunterSnapshotItem] = []
    stale_leads: List[PartyListResponse] = []
    recent_activity: List[ActivityLogResponse] = []
