from datetime import date, datetime

from pydantic import BaseModel


class ManagerCreate(BaseModel):
    manager_id: str
    manager_name: str
    region: str | None = None
    approval_limit: float | None = None
    discount_cap_pct: float | None = None
    phone: str | None = None
    email: str | None = None
    status: bool | str | None = None


class ManagerResponse(BaseModel):
    manager_id: str
    manager_name: str | None = None
    region: str | None = None
    approval_limit: float | None = None
    discount_cap_pct: float | None = None
    phone: str | None = None
    email: str | None = None
    status: bool | str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class HunterCreate(BaseModel):
    hunter_id: str
    name: str
    manager_id: str | None = None
    region: str | None = None
    specialization: str | None = None
    capacity: int | None = None
    cur_leads: int | None = None
    load_pct: float | None = None
    phone: str | None = None
    email: str | None = None
    join_date: date | None = None
    status: str | None = None


class HunterResponse(BaseModel):
    hunter_id: str
    name: str | None = None
    manager_id: str | None = None
    region: str | None = None
    specialization: str | None = None
    capacity: int | None = None
    cur_leads: int | None = None
    load_pct: float | None = None
    phone: str | None = None
    email: str | None = None
    join_date: date | None = None
    status: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}
