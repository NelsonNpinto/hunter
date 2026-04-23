from typing import Optional

from pydantic import BaseModel


class AssignLeadReq(BaseModel):
    hunter_id: str
    priority: Optional[str] = None
    notes: Optional[str] = None


class ReassignLeadReq(BaseModel):
    new_hunter_id: str
    reason: str


class StageChangeReq(BaseModel):
    new_stage: str
    note: Optional[str] = None
    lost_reason: Optional[str] = None


class AssignLeadRequest(AssignLeadReq):
    pass


class ReassignLeadRequest(ReassignLeadReq):
    pass
