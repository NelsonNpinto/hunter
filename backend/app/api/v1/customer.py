from fastapi import APIRouter, Depends, HTTPException, Query
from math import ceil
from sqlalchemy import MetaData, Table, func, select
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter()

@router.get("/customers")
def get_customers(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    table = Table("customer_master", MetaData(), autoload_with=db.get_bind())
    total = db.execute(select(func.count()).select_from(table)).scalar_one()
    offset = (page - 1) * page_size

    result = (
        db.execute(select(table).offset(offset).limit(page_size))
        .mappings()
        .all()
    )
    return {
        "data": [dict(row) for row in result],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": ceil(total / page_size),
        },
    }
