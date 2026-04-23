from typing import Optional

from pydantic import BaseModel


class HunterAssignmentReq(BaseModel):
    hunter_id: str
    entity_type: str
    entity_id: str
    assignment_mode: str = "EXCLUSIVE"
    effective_from: str
    reason: Optional[str] = None
