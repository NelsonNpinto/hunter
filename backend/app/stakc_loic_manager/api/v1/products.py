from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ...core.activity_logger import _dec, _dt
from ...core.database import get_db
from ... import models

router = APIRouter()


@router.get("")
def list_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    occasion: Optional[str] = None,
    status: Optional[str] = None,
    type: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(models.ProductMaster)
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            or_(
                models.ProductMaster.product_id.ilike(term),
                models.ProductMaster.product_name.ilike(term),
            )
        )
    if category:
        q = q.filter(models.ProductMaster.category == category)
    if occasion:
        q = q.filter(func.lower(models.ProductMaster.occasion) == occasion.strip().lower())
    if status:
        q = q.filter(models.ProductMaster.status == status)

    total = q.count()
    products = q.order_by(models.ProductMaster.product_id.asc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "items": [
            {
                "product_id": p.product_id,
                "design_code": p.design_code,
                "product_name": p.product_name,
                "category": p.category,
                "occasion": p.occasion,
                "gender": p.gender,
                "is_active": p.is_active,
                "status": p.status,
                "image_url": p.image_url,
                "last_update_date": _dt(p.last_update_date),
                "created_at": _dt(p.created_at),
                "updated_at": _dt(p.updated_at),
            }
            for p in products
        ],
    }


@router.get("/{product_id}")
def get_product_detail(product_id: str, db: Session = Depends(get_db)):
    product = db.query(models.ProductMaster).filter(models.ProductMaster.product_id == product_id).first()
    if not product:
        raise HTTPException(404, "Product not found")

    variants = (
        db.query(models.ProductVariant)
        .filter(models.ProductVariant.product_id == product_id)
        .order_by(models.ProductVariant.selling_price.asc().nullslast())
        .all()
    )
    stone_details = (
        db.query(models.VariantSkuDiamond)
        .filter(models.VariantSkuDiamond.product_id == product_id)
        .order_by(
            models.VariantSkuDiamond.variant_sku.asc(),
            models.VariantSkuDiamond.line_no.asc().nullslast(),
            models.VariantSkuDiamond.id.asc(),
        )
        .all()
    )
    images = (
        db.query(models.ProductImage)
        .filter(models.ProductImage.product_id == product_id)
        .order_by(models.ProductImage.created_at.desc().nullslast(), models.ProductImage.id.desc())
        .all()
    )
    order_stats = (
        db.query(
            func.count(func.distinct(models.SalesOrderLine.so_id)),
            func.coalesce(func.sum(models.SalesOrderLine.quantity), 0),
            func.coalesce(func.sum(models.SalesOrderLinePricing.line_total), 0),
        )
        .outerjoin(
            models.SalesOrderLinePricing,
            models.SalesOrderLinePricing.sol_id == models.SalesOrderLine.sol_id,
        )
        .filter(models.SalesOrderLine.product_id == product_id)
        .first()
    )

    image_items = [
        {
            "id": img.id,
            "image_url": img.image_url,
            "created_at": _dt(img.created_at),
        }
        for img in images
        if img.image_url
    ]

    return {
        "product_id": product.product_id,
        "design_code": product.design_code,
        "product_name": product.product_name,
        "category": product.category,
        "occasion": product.occasion,
        "gender": product.gender,
        "is_active": product.is_active,
        "status": product.status,
        "image_url": product.image_url,
        "last_update_date": _dt(product.last_update_date),
        "created_at": _dt(product.created_at),
        "updated_at": _dt(product.updated_at),
        "stats": {
            "total_orders": int(order_stats[0] or 0),
            "total_units_ordered": int(order_stats[1] or 0),
            "total_order_value": _dec(order_stats[2]),
            "variant_count": len(variants),
            "stone_detail_count": len(stone_details),
            "image_count": len(image_items),
        },
        "images": image_items,
        "variants": [
            {
                "variant_sku": v.variant_sku,
                "product_description": v.product_description,
                "karat": v.karat,
                "metal_type": v.metal_type,
                "gross_weight": _dec(v.gross_weight),
                "net_weight": _dec(v.net_weight),
                "total_gold_weight_gm": _dec(v.total_gold_weight_gm),
                "metal_weight_gm": _dec(v.metal_weight_gm),
                "finding_weight_gm": _dec(v.finding_weight_gm),
                "gold_rate_per_gm": _dec(v.gold_rate_per_gm),
                "gold_amount": _dec(v.gold_amount),
                "diamond_quality": v.diamond_quality,
                "total_carats": _dec(v.total_carats),
                "diamond_amount": _dec(v.diamond_amount),
                "making_charges": _dec(v.making_charges),
                "labour_charge": _dec(v.labour_charge),
                "base_price": _dec(v.base_price),
                "selling_price": _dec(v.selling_price),
                "certification": v.certification,
                "type": v.type,
                "updated_at": _dt(v.updated_at),
            }
            for v in variants
        ],
        "stone_details": [
            {
                "id": s.id,
                "variant_sku": s.variant_sku,
                "stone_detail_id": s.stone_detail_id,
                "line_no": s.line_no,
                "stone_type": s.stone_type,
                "pieces": s.pieces,
                "stone_shape": s.stone_shape,
                "carats_total": s.carats_total,
                "pointer_ct_pc": s.pointer_ct_pc,
                "size_mm": s.size_mm,
                "clarity": s.clarity,
                "color": s.color,
                "cut": s.cut,
                "diamond_id": s.diamond_id,
                "quality_label": s.quality_label,
                "quality_id": s.quality_id,
                "setting_type": s.setting_type,
                "rate_per_carat": s.rate_per_carat,
                "diamond_amount": s.diamond_amount,
            }
            for s in stone_details
        ],
    }


@router.get("/{product_id}/variants")
def product_variants(product_id: str, db: Session = Depends(get_db)):
    variants = db.query(models.ProductVariant).filter(models.ProductVariant.product_id == product_id).all()
    return [
        {
            "variant_sku": v.variant_sku,
            "product_id": v.product_id,
            "karat": v.karat,
            "metal_type": v.metal_type,
            "type": v.type,
            "gross_weight": _dec(v.gross_weight),
            "net_weight": _dec(v.net_weight),
            "total_gold_weight_gm": _dec(v.total_gold_weight_gm),
            "metal_weight_gm": _dec(v.metal_weight_gm),
            "gold_rate_per_gm": _dec(v.gold_rate_per_gm),
            "gold_amount": _dec(v.gold_amount),
            "diamond_weight": _dec(v.diamond_weight),
            "diamond_quality": v.diamond_quality,
            "total_carats": _dec(v.total_carats),
            "diamond_amount": _dec(v.diamond_amount),
            "making_charges": _dec(v.making_charges),
            "base_price": _dec(v.base_price),
            "selling_price": _dec(v.selling_price),
        }
        for v in variants
    ]
