from datetime import datetime
from nt import urandom
from typing import Optional

from pydantic import BaseModel


class ProductImages(BaseModel):
    product_id: int
    image_url: Optional[str] = None
    created_at: Optional[datetime] = None

class ProductCreate(BaseModel):
    design_code: str
    product_name: str
    category: Optional[str] = None
    occasion: Optional[str] = None
    gender: Optional[str] = None
    is_active: Optional[bool] = True
    image_url: Optional[str] = None
    status: Optional[str] = None
    last_update_date: Optional[datetime] = None


class ProductUpdate(BaseModel):
    design_code: Optional[str] = None
    product_name: Optional[str] = None
    category: Optional[str] = None
    occasion: Optional[str] = None
    gender: Optional[str] = None
    is_active: Optional[bool] = None
    image_url: Optional[str] = None
    status: Optional[str] = None
    last_update_date: Optional[datetime] = None


class ProductResponse(BaseModel):
    product_id: int
    design_code: str
    product_name: str
    category: Optional[str] = None
    occasion: Optional[str] = None
    gender: Optional[str] = None
    is_active: bool
    image_url: Optional[str] = None
    status: Optional[str] = None
    last_update_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
