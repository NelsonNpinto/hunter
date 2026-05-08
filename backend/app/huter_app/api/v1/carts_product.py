from datetime import datetime
import uuid
from pydantic import BaseModel, Field
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import MetaData, Table, delete, insert, select
from sqlalchemy.exc import NoSuchTableError
from sqlalchemy.orm import Session

from app.huter_app.core.database import get_db
from app.huter_app.models.product_cart import ProductCart , ProductCartSnapshot
from app.huter_app.schemas.cart_schema import CartItemCreate, CartItemResponse


router = APIRouter()


def _new_id(length: int = 10) -> str:
    return uuid.uuid4().hex[:length]


def _get_table(db: Session, candidates: tuple[str, ...]) -> Table | None:
    bind = db.get_bind()
    metadata = MetaData()
    for name in candidates:
        try:
            return Table(name, metadata, autoload_with=bind)
        except NoSuchTableError:
            continue
    return None


def _pick_first_col(table: Table, candidates: tuple[str, ...]):
    for c in candidates:
        if hasattr(table.c, c):
            return getattr(table.c, c)
    return None


def _insert_filtered(db: Session, table: Table, payload: dict[str, object]) -> None:
    if not payload:
        return
    filtered = {k: v for k, v in payload.items() if k in table.c}
    if filtered:
        db.execute(insert(table).values(**filtered))


# @router.post("/cart/items")
# def add_to_cart(
#     customer_id: str,
#     product_id: str,
#     variant_id: str,
#     unit_price: float,
#     quantity: int = Query(1, ge=1),
#     created_by: str | None = None,
#     db: Session = Depends(get_db),
# ):
#     if not created_by:
#         raise HTTPException(status_code=400, detail="created_by is required")

#     existing = (
#         db.query(ProductCart)
#         .filter(
#             ProductCart.customer_id == customer_id,
#             ProductCart.product_id == product_id,
#             ProductCart.variant_id == variant_id,
#         )
#         .first()
#     )

#     if existing:
#         existing.quantity = int(existing.quantity or 0) + int(quantity)
#         db.commit()
#         db.refresh(existing)
#         return {
#             "cart_id": existing.cart_id,
#             "customer_id": existing.customer_id,
#             "product_id": existing.product_id,
#             "variant_id": existing.variant_id,
#             "unit_price": existing.unit_price,
#             "quantity": existing.quantity,
#         }

#     item = ProductCart(
#         cart_id=_new_id(10),
#         customer_id=customer_id,
#         created_by=created_by,
#         product_id=product_id,
#         variant_id=variant_id,
#         unit_price=unit_price,
#         quantity=quantity,
#         added_at=datetime.utcnow(),
#     )
#     db.add(item)
#     db.commit()
#     db.refresh(item)

#     return {
#         "cart_id": item.cart_id,
#         "customer_id": item.customer_id,
#         "product_id": item.product_id,
#         "variant_id": item.variant_id,
#         "unit_price": item.unit_price,
#         "quantity": item.quantity,
#     }


# @router.get("/cart/items")
# def list_cart_items(customer_id: str, db: Session = Depends(get_db)):
#     items = (
#         db.query(ProductCart)
#         .filter(ProductCart.customer_id == customer_id)
#         .order_by(ProductCart.added_at.desc())
#         .all()
#     )
#     return {
#         "items": [
#             {
#                 "cart_id": i.cart_id,
#                 "customer_id": i.customer_id,
#                 "created_by": i.created_by,
#                 "product_id": i.product_id,
#                 "variant_id": i.variant_id,
#                 "unit_price": i.unit_price,
#                 "quantity": i.quantity,
#                 "added_at": i.added_at,
#             }
#             for i in items
#         ]
#     }


# @router.patch("/cart/items/{cart_id}")
# def patch_cart_item(
#     cart_id: str,
#     quantity: int | None = Query(None, ge=0),
#     unit_price: float | None = Query(None, ge=0),
#     customer_id: str | None = None,
#     db: Session = Depends(get_db),
# ):
#     item = db.query(ProductCart).filter(ProductCart.cart_id == cart_id).first()
#     if not item:
#         raise HTTPException(status_code=404, detail="Cart item not found")

#     if customer_id is not None and item.customer_id != customer_id:
#         raise HTTPException(status_code=404, detail="Cart item not found")

#     if quantity is not None:
#         if quantity == 0:
#             db.delete(item)
#             db.commit()
#             return {"message": "Cart item removed"}
#         item.quantity = int(quantity)

#     if unit_price is not None:
#         item.unit_price = float(unit_price)

#     db.commit()
#     db.refresh(item)
#     return {
#         "cart_id": item.cart_id,
#         "customer_id": item.customer_id,
#         "created_by": item.created_by,
#         "product_id": item.product_id,
#         "variant_id": item.variant_id,
#         "unit_price": item.unit_price,
#         "quantity": item.quantity,
#         "added_at": item.added_at,
#     }


# @router.delete("/cart/items/{cart_id}")
# def delete_cart_item(cart_id: str, customer_id: str | None = None, db: Session = Depends(get_db)):
#     item = db.query(ProductCart).filter(ProductCart.cart_id == cart_id).first()
#     if not item:
#         raise HTTPException(status_code=404, detail="Cart item not found")

#     if customer_id is not None and item.customer_id != customer_id:
#         raise HTTPException(status_code=404, detail="Cart item not found")

#     db.delete(item)
#     db.commit()
#     return {"message": "Cart item removed"}



class AddCartRequest(BaseModel):
    customer_id: str
    created_by: str
    quantity: int = Field(default=1, ge=1)
    product_detail: dict[str, Any]
    created_by: str

class PatchCartRequest(BaseModel):
    quantity: int | None = Field(default=None, ge=1)
    product_detail: dict[str, Any] | None = None

# cart with Snapshot approach
@router.post("/cart/items")
def add_to_cart(
    request: AddCartRequest,
    db: Session = Depends(get_db),
):
    if not request.created_by:
        raise HTTPException(status_code=400, detail="created_by is required")

    product_detail = request.product_detail or {}
    product_id = product_detail.get("product_id")
    variant_sku = product_detail.get("variant_sku") or product_detail.get("variant_id")
    unit_price = (
        product_detail.get("unit_price")
        or product_detail.get("selling_price")
        or product_detail.get("base_price")
    )

    if unit_price is None:
        raise HTTPException(
            status_code=400,
            detail="unit_price is required (or provide selling_price/base_price)",
        )

    existing = (
        db.query(ProductCart)
        .filter(
            ProductCart.customer_id == request.customer_id,
            ProductCart.product_id == product_id,
            ProductCart.variant_id == variant_sku,
        )
        .first()
    )

    if existing:
        existing.quantity = int(existing.quantity or 0) + int(request.quantity)
        db.commit()
        db.refresh(existing)
        return {
            "cart_id": existing.cart_id,
            "customer_id": existing.customer_id,
            "product_id": existing.product_id,
            "variant_id": existing.variant_id,
            # "unit_price": existing.unit_price,
            "quantity": existing.quantity,
        }

    item = ProductCart(
        cart_id=_new_id(10),
        customer_id=request.customer_id,
        created_by=request.created_by,
        product_id=product_id,
        variant_id=variant_sku,
        unit_price=unit_price,
        quantity=request.quantity,
        added_at=datetime.utcnow(),
    )

    product_snapshot = ProductCartSnapshot(
        snapshot_id=_new_id(10),
        cart_id=item.cart_id,
        product_id=item.product_id,
        variant_sku=product_detail.get("variant_sku"),
        product_description=product_detail.get("product_description"),
        karat=product_detail.get("karat"),
        metal_type=product_detail.get("metal_type"),

        gross_weight_gm=product_detail.get("gross_weight_gm"),
        metal_weight_gm=product_detail.get("metal_weight_gm"),
        finding_weight_gm=product_detail.get("finding_weight_gm"),

        gold_rate_per_gm=product_detail.get("gold_rate_per_gm"),
        gold_amount=product_detail.get("gold_amount"),

        diamond_quality=product_detail.get("diamond_quality"),
        total_carats=product_detail.get("total_carats"),
        diamond_amount=product_detail.get("diamond_amount"),

        certification=product_detail.get("certification"),

        making_charges=product_detail.get("making_charges"),
        labour_charge=product_detail.get("labour_charge"),
        base_price=product_detail.get("base_price"),
        selling_price=product_detail.get("selling_price"),

        product_type=product_detail.get("product_type"),
        diamond_line=product_detail.get("diamond_line"),

        full_snapshot=product_detail,


    )

    db.add_all([item, product_snapshot])
    db.commit()
    db.refresh(item)
    db.refresh(product_snapshot)

    return {
        "cart_id": item.cart_id,
        "customer_id": item.customer_id,
        "product_id": item.product_id,
        "variant_id": item.variant_id,
        "unit_price": item.unit_price,
        "quantity": item.quantity,
    }


@router.get("/cart/items")
def list_cart_items(customer_id: str, db: Session = Depends(get_db)):
    items = (
        db.query(ProductCart)
        .filter(ProductCart.customer_id == customer_id)
        .order_by(ProductCart.added_at.desc())
        .all()
    )
    product_snapshots = (
        db.query(ProductCartSnapshot)
        .filter(ProductCartSnapshot.cart_id.in_([i.cart_id for i in items]))
        .all()
    )
    return {
        "items": [
            {
                "cart_id": i.cart_id,
                "customer_id": i.customer_id,
                "created_by": i.created_by,
                "product_id": i.product_id,
                "variant_id": i.variant_id,
                "unit_price": i.unit_price,
                "quantity": i.quantity,
                "added_at": i.added_at,
                "product_snapshot": next(
                    (s.full_snapshot for s in product_snapshots if s.cart_id == i.cart_id),
                    None
                ),
            }
            for i in items
        ]
    }


@router.patch("/cart/{cart_id}")
def patch_cart(
    cart_id: str,
    request: PatchCartRequest,
    db: Session = Depends(get_db),
):
    cart = (
        db.query(ProductCart)
        .filter(ProductCart.cart_id == cart_id)
        .first()
    )

    if not cart:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found",
        )

    snapshot_updated = False

    if request.quantity is not None:
        cart.quantity = request.quantity

    if request.product_detail is not None:
        snapshot = cart.product_snapshot

        if not snapshot:
            raise HTTPException(
                status_code=404,
                detail="Product snapshot not found for this cart item",
            )

        product_detail = request.product_detail

        editable_fields = {
            "product_description",
            "karat",
            "metal_type",
            "gross_weight_gm",
            "metal_weight_gm",
            "finding_weight_gm",
            "gold_rate_per_gm",
            "gold_amount",
            "diamond_quality",
            "total_carats",
            "diamond_amount",
            "certification",
            "making_charges",
            "labour_charge",
            "base_price",
            "selling_price",
            "product_type",
            "diamond_line",
        }

        for field_name, field_value in product_detail.items():
            if field_name in editable_fields:
                setattr(snapshot, field_name, field_value)

        if "selling_price" in product_detail:
            cart.unit_price = product_detail["selling_price"]

        snapshot.full_snapshot = {
            **(snapshot.full_snapshot or {}),
            **product_detail,
        }

        snapshot_updated = True

    db.commit()
    db.refresh(cart)

    return {
        "message": "Cart patched successfully",
        "cart_id": cart.cart_id,
        "product_id": cart.product_id,
        "variant_id": cart.variant_id,
        "quantity": cart.quantity,
        "unit_price": cart.unit_price,
        "total_price": cart.unit_price * cart.quantity,
        "snapshot_updated": snapshot_updated,
    }

@router.delete("/cart/items/{cart_id}")
def delete_cart_item(cart_id: str, customer_id: str | None = None, db: Session = Depends(get_db)):
    item = db.query(ProductCart).filter(ProductCart.cart_id == cart_id).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if customer_id is not None and item.customer_id != customer_id:
        raise HTTPException(status_code=404, detail="Cart item not found")

    db.delete(item)
    db.commit()
    return {"message": "Cart item removed"}

