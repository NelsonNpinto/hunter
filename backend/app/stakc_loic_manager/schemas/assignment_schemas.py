from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# List response
# ---------------------------------------------------------------------------

class AssignmentListResponse(BaseModel):
    assignment_id: str
    party_id: Optional[str] = None
    party_name: Optional[str] = None       # joined from party_master
    hunter_id: Optional[str] = None
    hunter_name: Optional[str] = None      # joined from hunters
    territory_id: Optional[str] = None
    territory_name: Optional[str] = None   # joined from territories
    role_type: Optional[str] = None
    assigned_from: Optional[date] = None
    assigned_to: Optional[date] = None
    is_current: Optional[str] = None       # 'YES' or 'NO'
    reason: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PaginatedAssignmentResponse(BaseModel):
    items: List[AssignmentListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Request bodies
# ---------------------------------------------------------------------------

class AssignmentCreateRequest(BaseModel):
    party_id: Optional[str] = None
    hunter_id: str
    territory_id: Optional[str] = None
    role_type: str = "PRIMARY"   # PRIMARY | SECONDARY
    reason: str


class EndAssignmentRequest(BaseModel):
    reason: str
