from pydantic import BaseModel
from datetime import datetime


class CartItemCreate(BaseModel):
    customer_id: str
    created_by: str
    quantity: int
    product_detail: dict


class CartItemResponse(BaseModel):
    cart_id: str
    customer_id: str
    created_by: str
    product_id: str
    variant_id: str
    product_detail: dict
    unit_price: float
    quantity: int
    added_at: datetime

    class Config:
        orm_mode = True
