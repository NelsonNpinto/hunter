from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class OrderItemCreate(BaseModel):
    product_id: str
    product_name: str
    metal: str
    quality: str
    weight: str
    qty: int


class OrderCreate(BaseModel):
    customer_id: str
    items: List[OrderItemCreate]
    notes: Optional[str] = None


class OrderItemResponse(BaseModel):
    id: str
    order_id: str
    product_id: str
    product_name: str
    metal: str
    quality: str
    weight: str
    qty: int

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: str
    customer_id: str
    salesman_id: str
    status: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    items: List[OrderItemResponse] = []

    model_config = {"from_attributes": True}
