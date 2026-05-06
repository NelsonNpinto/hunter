from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

from app.huter_app.core.database import get_db
from app.huter_app.models.product_cart import ProductCart

# Import DB models here
from app.huter_app.models.sales_order_model import (
    SalesOrder,
    SalesOrderLine,
    SalesOrderLineDiamond,
    SalesOrderLineGold,
    SalesOrderLinePricing,
    SalesOrderPayments,
)

# Import Pydantic schemas here
from app.huter_app.schemas.sales_order_schema import (
    SalesOrderCreate,
    SalesOrderLineCreate,
    SalesOrderLineDiamondCreate,
    SalesOrderLineGoldCreate,
    SalesOrderLinePricingCreate,
    SalesOrderPaymentsCreate,
)

router = APIRouter()


def generate_so_id():
    return f"SO-{uuid4().hex[:10].upper()}"


def generate_sol_id():
    return f"SOL-{uuid4().hex[:10].upper()}"


def to_dict(model):
    if hasattr(model, "model_dump"):
        return model.model_dump(exclude_none=True)
    return model.dict(exclude_none=True)


class SalesOrderItemRequest(BaseModel):
    line: SalesOrderLineCreate
    diamonds: List[SalesOrderLineDiamondCreate] = []
    gold: Optional[SalesOrderLineGoldCreate] = None
    pricing: Optional[SalesOrderLinePricingCreate] = None


class PlaceOrderRequest(BaseModel):
    salesOrder: SalesOrderCreate
    items: List[SalesOrderItemRequest]
    payments: SalesOrderPaymentsCreate


@router.post("/place_order")
def place_order(payload: PlaceOrderRequest, db: Session = Depends(get_db)):
    try:
        so_id = generate_so_id()
        now = datetime.utcnow()

        # Create sales order
        sales_order_data = to_dict(payload.salesOrder)
        sales_order_data["soId"] = so_id
        sales_order_data.setdefault("status", "pending")
        sales_order_data.setdefault("manager_status", "pending")
        sales_order_data.setdefault("updated_at", now)

        sales_order = SalesOrder(**sales_order_data)
        db.add(sales_order)

        created_lines = []

        for item in payload.items:
            sol_id = generate_sol_id()

            # Create sales order line
            line_data = to_dict(item.line)
            line_data["soId"] = so_id
            line_data["solId"] = sol_id

            order_line = SalesOrderLine(**line_data)
            db.add(order_line)

            # Create diamond lines
            for diamond in item.diamonds:
                diamond_data = to_dict(diamond)
                diamond_data["solId"] = sol_id
                diamond_data.setdefault("created_at", now)
                diamond_data.setdefault("updated_at", now)

                diamond_line = SalesOrderLineDiamond(**diamond_data)
                db.add(diamond_line)

            # Create gold line
            if item.gold:
                gold_data = to_dict(item.gold)
                gold_data["solId"] = sol_id
                gold_data.setdefault("created_at", now)
                gold_data.setdefault("updated_at", now)

                gold_line = SalesOrderLineGold(**gold_data)
                db.add(gold_line)

            # Create pricing line
            if item.pricing:
                pricing_data = to_dict(item.pricing)
                pricing_data["solId"] = sol_id
                pricing_data.setdefault("variantSku", item.line.variantSku)
                pricing_data.setdefault("productId", item.line.productId)
                pricing_data.setdefault("quantity", item.line.quantity)
                pricing_data.setdefault("created_at", now)
                pricing_data.setdefault("updated_at", now)

                pricing_line = SalesOrderLinePricing(**pricing_data)
                db.add(pricing_line)

            created_lines.append({
                "solId": sol_id,
                "soId": so_id,
                "variantSku": item.line.variantSku,
                "productId": item.line.productId,
                "quantity": item.line.quantity,
            })

        # Create payment
        payment_data = to_dict(payload.payments)
        payment_data["soId"] = so_id
        payment_data.setdefault("created_at", now)
        payment_data.setdefault("updated_at", now)

        payment = SalesOrderPayments(**payment_data)
        db.add(payment)

        # Clean cart after placing order
        db.query(ProductCart).filter(
            ProductCart.customerId == payload.salesOrder.customerId
        ).delete(synchronize_session=False)

        db.commit()

        return {
            "message": "Order placed successfully",
            "soId": so_id,
            "items": created_lines,
        }

    except SQLAlchemyError as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Database error while placing order: {str(e)}"
        )

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error while placing order: {str(e)}"
        )