from fastapi import APIRouter, Depends, HTTPException, Query
from math import ceil
from sqlalchemy import MetaData, Table, func, select
from sqlalchemy.orm import Session

from app.huter_app.core.database import get_db


router = APIRouter()


@router.get("/products")
def get_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    table = Table("product_master", MetaData(), autoload_with=db.get_bind())
    total = db.execute(select(func.count()).select_from(table)).scalar_one()
    offset = (page - 1) * page_size

    result = (
        db.execute(select(table).offset(offset).limit(page_size))
        .mappings()
        .all()
    )

    return {
        "items": [dict(row) for row in result],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": ceil(total / page_size) if page_size else 0,
    }


@router.get("/products/{product_id}")
def get_product(product_id: str, db: Session = Depends(get_db)):
    table = Table("product_master", MetaData(), autoload_with=db.get_bind())
    result = (
        db.execute(select(table).where(table.c.product_id == product_id))
        .mappings()
        .first()
    )
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    return dict(result)



@router.get("/product_variants/{product_id}")
def get_product_variants(
    product_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    table = Table("product_variant", MetaData(), autoload_with=db.get_bind())
    base_query = table.c.product_id == product_id
    total = (
        db.execute(select(func.count()).select_from(table).where(base_query))
        .scalar_one()
    )
    offset = (page - 1) * page_size

    result = (
        db.execute(
            select(table)
            .where(base_query)
            .offset(offset)
            .limit(page_size)
        )
        .mappings()
        .all()
    )

    return {
        "items": [dict(row) for row in result],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": ceil(total / page_size) if page_size else 0,
    }



@router.get("/product_variant/{variant_sku}")
def get_product_variant(variant_sku: str, db: Session = Depends(get_db)):
    table = Table("product_variant", MetaData(), autoload_with=db.get_bind())
    result = (
        db.execute(select(table).where(table.c.variant_sku == variant_sku))
        .mappings()
        .first()
    )
    if not result:
        raise HTTPException(status_code=404, detail="Product variant not found")
    return dict(result)



@router.get("/product_stone_detail/{product_id}")
def get_product_stone_detail(product_id: str, db: Session = Depends(get_db)):
    table = Table("product_stone_detail", MetaData(), autoload_with=db.get_bind())
    result = (
        db.execute(select(table).where(table.c.product_id == product_id))
        .mappings()
        .first()
    )
    if not result:
        raise HTTPException(status_code=404, detail="Product stone detail not found")
    return dict(result)


@router.get("/product_stone_detail/{product_id}/{stone_id}")
def get_product_stone_detail(product_id: str, stone_id: str, db: Session = Depends(get_db)):
    table = Table("product_stone_detail", MetaData(), autoload_with=db.get_bind())
    result = (
        db.execute(select(table).where(table.c.product_id == product_id, table.c.stone_detail_id == stone_id))
        .mappings()
        .first()
    )
    if not result:
        raise HTTPException(status_code=404, detail="Product stone detail not found")
    return dict(result)



