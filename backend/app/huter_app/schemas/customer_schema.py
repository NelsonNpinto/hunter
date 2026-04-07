from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


class CustomerCreate(BaseModel):
    customer_code: str
    customer_name: str
    customer_type: str
    price_tier: str
    margin_pct: float
    contact_person: str
    phone: str
    email: EmailStr
    address: str
    city: str
    gst_number: Optional[str] = None
    pan_number: Optional[str] = None
    credit_limit: float
    credit_days: int
    lat: Optional[float] = None
    lng: Optional[float] = None


class CustomerResponse(BaseModel):
    customer_id: str
    customer_code: str
    customer_name: str | None = None
    customer_type: str | None = None
    price_tier: str | None = None
    margin_pct: float | None = None
    contact_person: str | None = None
    phone: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    city: str | None = None
    gst_number: Optional[str] = None
    pan_number: Optional[str] = None
    credit_limit: float | None = None
    credit_days: int | None = None
    outstanding_balance: float | None = None
    status: str | None = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    
    model_config = {"from_attributes": True}


class CustomerUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_type: Optional[str] = None
    price_tier: Optional[str] = None
    margin_pct: Optional[float] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    city: Optional[str] = None
    gst_number: Optional[str] = None
    pan_number: Optional[str] = None
    credit_limit: Optional[float] = None
    credit_days: Optional[int] = None
    status: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
