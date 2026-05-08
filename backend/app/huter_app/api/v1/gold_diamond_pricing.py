from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.huter_app.core.database import get_db
from sqlalchemy import Table, MetaData

from app.huter_app.schemas.gold_diamond_price_schema import DiamondPricingRequest, DiamondPricingResponse

from fastapi import APIRouter, HTTPException
import re
import requests
from bs4 import BeautifulSoup


GOODRETURNS_GOLD_URL = "https://www.goodreturns.in/gold-rates/"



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



def clean_price(value: str) -> float:
    value = value.replace("₹", "").replace(",", "").strip()
    return float(value)


def fetch_goodreturns_gold_rates():
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0 Safari/537.36"
        )
    }

    response = requests.get(
        GOODRETURNS_GOLD_URL,
        headers=headers,
        timeout=15
    )
    response.raise_for_status()

    text = BeautifulSoup(response.text, "html.parser").get_text(" ", strip=True)

    date_match = re.search(r"Gold Price in India\s+(\d{1,2}\s+\w+\s+\d{4})", text)
    rate_24k = re.search(r"24K\s*Gold\s*/g\s*₹([\d,]+)", text)
    rate_22k = re.search(r"22K\s*Gold\s*/g\s*₹([\d,]+)", text)
    rate_18k = re.search(r"18K\s*Gold\s*/g\s*₹([\d,]+)", text)

    if not all([rate_24k, rate_22k, rate_18k]):
        raise ValueError("Could not parse GoodReturns gold rates")

    return {
        "source": "GoodReturns",
        "date": date_match.group(1) if date_match else None,
        "currency": "INR",
        "unit": "gram",
        "rates": {
            "24K": clean_price(rate_24k.group(1)),
            "22K": clean_price(rate_22k.group(1)),
            "18K": clean_price(rate_18k.group(1)),
        }
    }


@router.get("/gold-rates/goodreturns")
def get_goodreturns_rates():
    try:
        result = fetch_goodreturns_gold_rates()

        new_result = {
            "source": result["source"],
            "date": result["date"],
            "currency": result["currency"],
            "unit": result["unit"],
            "rates": {
                "24K": result["rates"]["24K"],
                "22K": result["rates"]["22K"],
                "18K": result["rates"]["18K"],
                "16K": result["rates"]["24K"] * 0.6667,
                "14K": result["rates"]["24K"] * 0.5833,
                "12K": result["rates"]["24K"] * 0.5,
                "11K": result["rates"]["24K"] * 0.4583,
                "10K": result["rates"]["24K"] * 0.4167,

            }
        }
        # print(new_result)
        return new_result
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch GoodReturns gold rates: {str(e)}"
        )