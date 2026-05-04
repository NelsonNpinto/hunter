from typing import Optional

from pydantic import BaseModel, Field


class CreateLeadReq(BaseModel):
    party_name: str = Field(..., min_length=1, max_length=200)
    source: str = Field(..., pattern="^(WALK_IN|REFERRAL|EXHIBITION|STATIC_IMPORT|ONLINE_INQUIRY|TRADE_FAIR|COLD_CALL|SOCIAL_MEDIA)$")
    customer_type: str = Field(..., pattern="^(RETAILER|DISTRIBUTOR|WHOLESALE)$")
    city: str = Field(..., min_length=1, max_length=100)
    priority: str = Field(..., pattern="^(HIGH|MEDIUM|LOW)$")
    interest_category: Optional[str] = Field(None, max_length=100)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=150)
    address: Optional[str] = None
    area: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    gst_number: Optional[str] = Field(None, max_length=20)
    lat: Optional[float] = None
    lng: Optional[float] = None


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
