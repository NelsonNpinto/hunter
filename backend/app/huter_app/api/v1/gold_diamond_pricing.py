from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.huter_app.core.database import get_db
from sqlalchemy import Table, MetaData

from app.huter_app.schemas.gold_diamond_price_schema import DiamondPricingRequest, DiamondPricingResponse



router = APIRouter()




from fastapi import Depends, HTTPException
from sqlalchemy import Table, MetaData, and_
from sqlalchemy.orm import Session


@router.get("/dynamic_pricing")
def get_diamond_pricing(
    request: DiamondPricingRequest = Depends(),
    paldb: Session = Depends(get_db)
):  

    pieces = request.pieces
    diamond_price_table = Table(
        "diamond_selling_rates",
        MetaData(),
        autoload_with=paldb.bind
    )

    query = (
        diamond_price_table
        .select()
        .where(
            and_(
                diamond_price_table.c["mmFrom"] <= request.size_mm,
                diamond_price_table.c["mmTo"] >= request.size_mm,
                diamond_price_table.c["isActive"] == True
            )
        )
    )

    row = paldb.execute(query).mappings().first()
    print(row)

    price_column = request.quality.value
    pointers = row["pointers"]
    carat = pointers*pieces
    per_weight_rate = row[price_column]
    amount = carat * per_weight_rate

    if not row:
        raise HTTPException(
            status_code=404,
            detail=f"No diamond pricing found for size_mm {request.size_mm}"
        )
    

    


    return {
        "size_mm": request.size_mm,
        "mmlabel":row["mmLabel"],
        "matched_range": {
            "mmFrom": row["mmFrom"],
            "mmTo": row["mmTo"]
        },
        "diamond_quality": request.quality.name,
        "sieve_size": row["sieve"],
        "pointers":pointers,
        "pieces":pieces,
        "carats":carat,
        "per_weight_rate":per_weight_rate,
        "amount":amount,
        "currency": row["currency"]
    }