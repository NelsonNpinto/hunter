from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator, model_validator


# ---------------------------------------------------------------------------
# Sub-item schemas (used inside PartyDetailResponse)
# ---------------------------------------------------------------------------

class NoteItem(BaseModel):
    note_id: int
    id: int
    note_type: Optional[str] = None
    note_text: Optional[str] = None
    is_private: Optional[bool] = None
    created_by_name: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ActivityLogItem(BaseModel):
    log_id: int
    id: int
    activity_id: int
    action: Optional[str] = None
    actor_name: Optional[str] = None
    actor_role: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    field_changed: Optional[str] = None
    note: Optional[str] = None
    timestamp: Optional[datetime] = None

    model_config = {"from_attributes": True}


class StageHistoryItem(BaseModel):
    id: int
    from_stage: Optional[str] = None
    to_stage: Optional[str] = None
    changed_by: Optional[str] = None
    changed_by_role: Optional[str] = None
    transitioned_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class VisitLogItem(BaseModel):
    visit_id: str
    visit_date: Optional[date] = None
    visit_type: Optional[str] = None
    outcome: Optional[str] = None
    remarks: Optional[str] = None
    next_followup_date: Optional[date] = None

    model_config = {"from_attributes": True}


class AssignmentHistoryItem(BaseModel):
    assignment_id: str
    hunter_id: Optional[str] = None
    role_type: Optional[str] = None
    assigned_from: Optional[date] = None
    assigned_to: Optional[date] = None
    is_current: Optional[str] = None  # 'YES' or 'NO'
    reason: Optional[str] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# List response — used in tables, dashboard widgets, stale leads list
# ---------------------------------------------------------------------------

class PartyListResponse(BaseModel):
    party_id: str
    party_name: Optional[str] = None
    party_type: Optional[str] = None
    city: Optional[str] = None
    area: Optional[str] = None
    stage: Optional[str] = None
    priority: Optional[str] = None
    assigned_hunter_id: Optional[str] = None
    hunter_name: Optional[str] = None        # joined from hunters
    source: Optional[str] = None
    interest_category: Optional[str] = None
    estimated_order_value: Optional[float] = None
    last_activity_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Detail response — full party record with nested tabs data
# ---------------------------------------------------------------------------

class PartyDetailResponse(PartyListResponse):
    # Additional master fields
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    state: Optional[str] = None
    gst_number: Optional[str] = None
    credit_limit: Optional[float] = None
    # Territory / Manager info (joined)
    territory_id: Optional[str] = None
    territory_name: Optional[str] = None
    assigned_manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    # Conversion / Loss fields
    converted_at: Optional[datetime] = None
    converted_customer_id: Optional[str] = None
    converted_order_id: Optional[str] = None
    lost_reason: Optional[str] = None
    # Nested tabs
    notes: List[NoteItem] = []
    activity_log: List[ActivityLogItem] = []
    stage_history: List[StageHistoryItem] = []
    visit_log: List[VisitLogItem] = []
    assignment_history: List[AssignmentHistoryItem] = []


# ---------------------------------------------------------------------------
# Paginated list wrapper
# ---------------------------------------------------------------------------

class PaginatedPartyResponse(BaseModel):
    items: List[PartyListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Pipeline summary item
# ---------------------------------------------------------------------------

class PipelineStageSummary(BaseModel):
    stage: str
    count: int
    total_estimated_value: float


# ---------------------------------------------------------------------------
# Request bodies
# ---------------------------------------------------------------------------

VALID_STAGES = {
    "UNASSIGNED", "ASSIGNED", "CONTACTED",
    "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION",
    "CONVERTED", "LOST",
}


class PartyAssignRequest(BaseModel):
    hunter_id: str
    priority: Optional[str] = None
    notes: Optional[str] = None


class PartyReassignRequest(BaseModel):
    new_hunter_id: str
    reason: str


class PartyStageChangeRequest(BaseModel):
    new_stage: str
    reason: Optional[str] = None

    @field_validator("new_stage")
    @classmethod
    def validate_stage(cls, v: str) -> str:
        if v not in VALID_STAGES:
            raise ValueError(f"new_stage must be one of: {', '.join(sorted(VALID_STAGES))}")
        return v

    @model_validator(mode="after")
    def require_reason_if_lost(self) -> "PartyStageChangeRequest":
        if self.new_stage == "LOST" and not self.reason:
            raise ValueError("reason is required when new_stage is 'LOST'")
        return self


class PartyUpdateRequest(BaseModel):
    party_name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    area: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    priority: Optional[str] = None
    interest_category: Optional[str] = None
    credit_limit: Optional[float] = None
    source: Optional[str] = None
