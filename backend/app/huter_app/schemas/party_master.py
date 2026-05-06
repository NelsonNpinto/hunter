from datetime import date, datetime

import enum

from pydantic import BaseModel


class PartStageStatus(str, enum.Enum):
    LOST = "LOST"
    QUALIFIED = "QUALIFIED"
    ACTIVE_CUSTOMER = "ACTIVE_CUSTOMER"
    NEW = "NEW"
    CONVERTED = "CONVERTED"
    NEGOTIATION = "NEGOTIATION"


class PartyMasterUpdate(BaseModel):
        partyId: str
        partyName: str | None = None
        contactPerson: str | None = None
        phone: str | None = None
        email: str | None = None
        address: str | None = None
        city: str | None = None
        state: str | None = None
        country: str | None = None
        pincode: str | None = None
        stage: PartStageStatus | None = None
     



