"""
Product catalog endpoints.

Routes (prefix /api/v1/manager/products):
  GET  /categories        — distinct categories for filter dropdowns (BEFORE /{product_id})
  GET  /                  — list products (filtered, paginated)
  GET  /{product_id}      — product detail with variants + stone details + order stats
  GET  /{product_id}/variants — all variants for a product
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select, or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.product import ProductMaster, ProductVariant, ProductStoneDetail
from app.stakc_loic_manager.models.sales_order import SalesOrderLine
from app.stakc_loic_manager.schemas.product_schemas import (
    ProductListResponse,
    ProductDetailResponse,
    PaginatedProductResponse,
    ProductVariantResponse,
    ProductStoneDetailResponse,
    ProductOrderStats,
)

router = APIRouter()


# ---------------------------------------------------------------------------
# GET /categories  — MUST be before /{product_id}
# ---------------------------------------------------------------------------

@router.get("/categories", response_model=list[str])
def get_product_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Distinct category values for use in filter dropdowns."""
    rows = (
        db.query(ProductMaster.category)
          .filter(ProductMaster.category.isnot(None))
          .distinct()
          .order_by(ProductMaster.category)
          .all()
    )
    return [r[0] for r in rows]


# ---------------------------------------------------------------------------
# GET /  — list products
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedProductResponse)
def list_products(
    category: Optional[str] = Query(None),
    gender: Optional[str] = Query(None),
    occasion: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Correlated subquery to get product_type from first variant
    product_type_sq = (
        select(ProductVariant.product_type)
        .where(ProductVariant.product_id == ProductMaster.product_id)
        .limit(1)
        .correlate(ProductMaster)
        .scalar_subquery()
    )

    q = db.query(ProductMaster, product_type_sq.label("product_type"))

    if category:
        q = q.filter(ProductMaster.category == category)
    if gender:
        q = q.filter(ProductMaster.gender == gender)
    if occasion:
        q = q.filter(ProductMaster.occasion == occasion)
    if is_active is not None:
        q = q.filter(ProductMaster.is_active == is_active)
    if search:
        q = q.filter(
            or_(
                ProductMaster.product_name.ilike(f"%{search}%"),
                ProductMaster.design_code.ilike(f"%{search}%"),
            )
        )

    total = q.count()
    rows = q.order_by(ProductMaster.product_name).offset(skip).limit(limit).all()

    items = [
        ProductListResponse(
            product_id=p.product_id,
            design_code=p.design_code,
            product_name=p.product_name,
            category=p.category,
            occasion=p.occasion,
            gender=p.gender,
            product_type=pt,
            status=p.status,
            is_active=p.is_active,
        )
        for p, pt in rows
    ]
    return PaginatedProductResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{product_id}/variants  — MUST be before /{product_id}
# ---------------------------------------------------------------------------

@router.get("/{product_id}/variants", response_model=list[ProductVariantResponse])
def get_product_variants(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.query(ProductMaster).filter(ProductMaster.product_id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    variants = (
        db.query(ProductVariant)
          .filter(ProductVariant.product_id == product_id)
          .all()
    )
    return [
        ProductVariantResponse(
            variant_sku=v.variant_sku,
            product_id=v.product_id,
            product_description=v.product_description,
            karat=v.karat,
            metal_type=v.metal_type,
            gross_weight_gm=v.gross_weight_gm,
            metal_weight_gm=v.metal_weight_gm,
            finding_weight_gm=v.finding_weight_gm,
            gold_rate_per_gm=v.gold_rate_per_gm,
            gold_amount=v.gold_amount,
            diamond_quality=v.diamond_quality,
            total_carats=v.total_carats,
            diamond_amount=v.diamond_amount,
            certification=v.certification,
            making_charges=v.making_charges,
            base_price=v.base_price,
            selling_price=v.selling_price,
            product_type=v.product_type,
            labour_charge=v.labour_charge,
        )
        for v in variants
    ]


# ---------------------------------------------------------------------------
# GET /{product_id}  — full product detail
# ---------------------------------------------------------------------------

@router.get("/{product_id}", response_model=ProductDetailResponse)
def get_product_detail(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.query(ProductMaster).filter(ProductMaster.product_id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Variants
    variant_rows = (
        db.query(ProductVariant)
          .filter(ProductVariant.product_id == product_id)
          .all()
    )
    variants = [
        ProductVariantResponse(
            variant_sku=v.variant_sku,
            product_id=v.product_id,
            product_description=v.product_description,
            karat=v.karat,
            metal_type=v.metal_type,
            gross_weight_gm=v.gross_weight_gm,
            metal_weight_gm=v.metal_weight_gm,
            finding_weight_gm=v.finding_weight_gm,
            gold_rate_per_gm=v.gold_rate_per_gm,
            gold_amount=v.gold_amount,
            diamond_quality=v.diamond_quality,
            total_carats=v.total_carats,
            diamond_amount=v.diamond_amount,
            certification=v.certification,
            making_charges=v.making_charges,
            base_price=v.base_price,
            selling_price=v.selling_price,
            product_type=v.product_type,
            labour_charge=v.labour_charge,
        )
        for v in variant_rows
    ]

    # Stone details
    stone_rows = (
        db.query(ProductStoneDetail)
          .filter(ProductStoneDetail.product_id == product_id)
          .all()
    )
    stone_details = [
        ProductStoneDetailResponse(
            stone_detail_id=s.stone_detail_id,
            product_id=s.product_id,
            stone_type=s.stone_type,
            pieces=s.pieces,
            stone_shape=s.stone_shape,
            carats_total=s.carats_total,
            pointer_ct_pc=s.pointer_ct_pc,
            size_mm=s.size_mm,
            clarity=s.clarity,
            color=s.color,
            cut=s.cut,
            quality_label=s.quality_label,
            quality_id=s.quality_id,
            setting_type=s.setting_type,
            rate_per_carat=s.rate_per_carat,
            diamond_amount=s.diamond_amount,
        )
        for s in stone_rows
    ]

    # Order stats
    order_stats_row = (
        db.query(
            func.count(SalesOrderLine.sol_id).label("total_orders"),
            func.coalesce(func.sum(SalesOrderLine.quantity), 0).label("total_quantity"),
        )
        .filter(SalesOrderLine.product_id == product_id)
        .first()
    )
    order_stats = ProductOrderStats(
        total_orders=order_stats_row.total_orders or 0,
        total_quantity=int(order_stats_row.total_quantity or 0),
    )

    # product_type from first variant
    first_variant_type = variants[0].product_type if variants else None

    return ProductDetailResponse(
        product_id=product.product_id,
        design_code=product.design_code,
        product_name=product.product_name,
        category=product.category,
        occasion=product.occasion,
        gender=product.gender,
        product_type=first_variant_type,
        status=product.status,
        is_active=product.is_active,
        image_url=product.image_url,
        variants=variants,
        stone_details=stone_details,
        order_stats=order_stats,
    )
