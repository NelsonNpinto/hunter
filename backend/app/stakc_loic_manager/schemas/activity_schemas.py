from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class ActivityLogResponse(BaseModel):
    log_id: int
    id: int
    activity_id: int
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    action: Optional[str] = None
    actor_id: Optional[str] = None
    actor_role: Optional[str] = None
    actor_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    field_changed: Optional[str] = None
    note: Optional[str] = None
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None
    timestamp: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PaginatedActivityResponse(BaseModel):
    items: List[ActivityLogResponse]
    total: int
    skip: int
    limit: int
