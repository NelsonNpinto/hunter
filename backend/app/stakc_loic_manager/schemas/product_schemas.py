from typing import List, Optional

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Sub-items
# ---------------------------------------------------------------------------

class ProductVariantResponse(BaseModel):
    variant_sku: str
    product_id: Optional[str] = None
    product_description: Optional[str] = None
    karat: Optional[str] = None
    metal_type: Optional[str] = None
    gross_weight_gm: Optional[float] = None
    metal_weight_gm: Optional[float] = None
    finding_weight_gm: Optional[float] = None
    gold_rate_per_gm: Optional[float] = None
    gold_amount: Optional[float] = None
    diamond_quality: Optional[str] = None
    total_carats: Optional[float] = None
    diamond_amount: Optional[float] = None
    certification: Optional[str] = None
    making_charges: Optional[float] = None
    base_price: Optional[float] = None
    selling_price: Optional[float] = None
    product_type: Optional[str] = None
    labour_charge: Optional[float] = None

    model_config = {"from_attributes": True}


class ProductStoneDetailResponse(BaseModel):
    stone_detail_id: int
    product_id: Optional[str] = None
    stone_type: Optional[str] = None
    pieces: Optional[int] = None
    stone_shape: Optional[str] = None
    carats_total: Optional[float] = None
    pointer_ct_pc: Optional[float] = None
    size_mm: Optional[str] = None
    clarity: Optional[str] = None
    color: Optional[str] = None
    cut: Optional[str] = None
    quality_label: Optional[str] = None
    quality_id: Optional[str] = None
    setting_type: Optional[str] = None
    rate_per_carat: Optional[float] = None
    diamond_amount: Optional[float] = None

    model_config = {"from_attributes": True}


class ProductOrderStats(BaseModel):
    total_orders: int = 0
    total_quantity: int = 0


# ---------------------------------------------------------------------------
# List response
# ---------------------------------------------------------------------------

class ProductListResponse(BaseModel):
    product_id: str
    design_code: Optional[str] = None
    product_name: Optional[str] = None
    category: Optional[str] = None
    occasion: Optional[str] = None
    gender: Optional[str] = None
    product_type: Optional[str] = None   # from first variant
    status: Optional[str] = None
    is_active: Optional[bool] = None

    model_config = {"from_attributes": True}


class PaginatedProductResponse(BaseModel):
    items: List[ProductListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Detail response
# ---------------------------------------------------------------------------

class ProductDetailResponse(ProductListResponse):
    image_url: Optional[str] = None
    variants: List[ProductVariantResponse] = []
    stone_details: List[ProductStoneDetailResponse] = []
    order_stats: Optional[ProductOrderStats] = None
