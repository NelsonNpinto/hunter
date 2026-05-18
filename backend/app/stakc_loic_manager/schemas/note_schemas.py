from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class NoteResponse(BaseModel):
    note_id: int
    id: int
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    note_type: Optional[str] = None
    note_text: Optional[str] = None
    is_private: Optional[bool] = None
    created_by: Optional[str] = None
    created_by_name: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class NoteCreateRequest(BaseModel):
    entity_type: str      # PARTY | ORDER | HUNTER | TERRITORY | etc.
    entity_id: str
    note_type: str        # GENERAL | FOLLOWUP | CONCERN | OBSERVATION
    note_text: str
    is_private: bool = False
