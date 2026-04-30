from datetime import datetime
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import MetaData, Table, delete, insert, select
from sqlalchemy.exc import NoSuchTableError
from sqlalchemy.orm import Session

from app.huter_app.core.database import get_db
from app.huter_app.models.product_cart import ProductCart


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


@router.post("/cart/items")
def add_to_cart(
    customer_id: str,
    product_id: str,
    variant_id: str,
    unit_price: float,
    quantity: int = Query(1, ge=1),
    created_by: str | None = None,
    db: Session = Depends(get_db),
):
    if not created_by:
        raise HTTPException(status_code=400, detail="created_by is required")

    existing = (
        db.query(ProductCart)
        .filter(
            ProductCart.customer_id == customer_id,
            ProductCart.product_id == product_id,
            ProductCart.variant_id == variant_id,
        )
        .first()
    )

    if existing:
        existing.quantity = int(existing.quantity or 0) + int(quantity)
        db.commit()
        db.refresh(existing)
        return {
            "cart_id": existing.cart_id,
            "customer_id": existing.customer_id,
            "product_id": existing.product_id,
            "variant_id": existing.variant_id,
            "unit_price": existing.unit_price,
            "quantity": existing.quantity,
        }

    item = ProductCart(
        cart_id=_new_id(10),
        customer_id=customer_id,
        created_by=created_by,
        product_id=product_id,
        variant_id=variant_id,
        unit_price=unit_price,
        quantity=quantity,
        added_at=datetime.utcnow(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)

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
            }
            for i in items
        ]
    }


@router.patch("/cart/items/{cart_id}")
def patch_cart_item(
    cart_id: str,
    quantity: int | None = Query(None, ge=0),
    unit_price: float | None = Query(None, ge=0),
    customer_id: str | None = None,
    db: Session = Depends(get_db),
):
    item = db.query(ProductCart).filter(ProductCart.cart_id == cart_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if customer_id is not None and item.customer_id != customer_id:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if quantity is not None:
        if quantity == 0:
            db.delete(item)
            db.commit()
            return {"message": "Cart item removed"}
        item.quantity = int(quantity)

    if unit_price is not None:
        item.unit_price = float(unit_price)

    db.commit()
    db.refresh(item)
    return {
        "cart_id": item.cart_id,
        "customer_id": item.customer_id,
        "created_by": item.created_by,
        "product_id": item.product_id,
        "variant_id": item.variant_id,
        "unit_price": item.unit_price,
        "quantity": item.quantity,
        "added_at": item.added_at,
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

