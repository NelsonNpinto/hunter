from typing import Optional

from pydantic import BaseModel


class OrderActionReq(BaseModel):
    remarks: Optional[str] = None


class OrderApproveReq(BaseModel):
    decision_reason: Optional[str] = None


class OrderRejectReq(BaseModel):
    remarks: Optional[str] = None
    rejection_reason: Optional[str] = None
    decision_reason: Optional[str] = None


class OrderActionRequest(OrderActionReq):
    pass


class OrderRejectRequest(OrderRejectReq):
    pass
