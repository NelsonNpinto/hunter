from fastapi import APIRouter, Depends, HTTPException, Query, status
from math import ceil
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import List
import uuid
from datetime import datetime

from app.core.database import get_db
from app.models.users import User
from app.api.v1.auth import get_current_user
from app.schemas.order_schema import OrderCreate, OrderResponse, OrderItemResponse

router = APIRouter()


def _ensure_orders_tables(db: Session):
    db.execute(text("""
        CREATE TABLE IF NOT EXISTS orders (
            id VARCHAR(36) PRIMARY KEY,
            customer_id VARCHAR(100) NOT NULL,
            salesman_id VARCHAR(36) NOT NULL,
            status VARCHAR(50) NOT NULL DEFAULT 'pending',
            notes TEXT,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    """))
    db.execute(text("""
        CREATE TABLE IF NOT EXISTS order_items (
            id VARCHAR(36) PRIMARY KEY,
            order_id VARCHAR(36) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            product_id VARCHAR(100) NOT NULL,
            product_name VARCHAR(255) NOT NULL,
            metal VARCHAR(100) NOT NULL,
            quality VARCHAR(50) NOT NULL,
            weight VARCHAR(50) NOT NULL DEFAULT '5g',
            qty INTEGER NOT NULL DEFAULT 1
        )
    """))
    db.commit()


@router.post("/", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_orders_tables(db)
    order_id = str(uuid.uuid4())
    now = datetime.utcnow()

    db.execute(text("""
        INSERT INTO orders (id, customer_id, salesman_id, status, notes, created_at, updated_at)
        VALUES (:id, :customer_id, :salesman_id, :status, :notes, :created_at, :updated_at)
    """), {
        "id": order_id,
        "customer_id": order_data.customer_id,
        "salesman_id": str(current_user.id),
        "status": "pending",
        "notes": order_data.notes,
        "created_at": now,
        "updated_at": now,
    })

    item_rows = []
    for item in order_data.items:
        item_id = str(uuid.uuid4())
        db.execute(text("""
            INSERT INTO order_items (id, order_id, product_id, product_name, metal, quality, weight, qty)
            VALUES (:id, :order_id, :product_id, :product_name, :metal, :quality, :weight, :qty)
        """), {
            "id": item_id,
            "order_id": order_id,
            "product_id": item.product_id,
            "product_name": item.product_name,
            "metal": item.metal,
            "quality": item.quality,
            "weight": item.weight,
            "qty": item.qty,
        })
        item_rows.append(OrderItemResponse(
            id=item_id,
            order_id=order_id,
            product_id=item.product_id,
            product_name=item.product_name,
            metal=item.metal,
            quality=item.quality,
            weight=item.weight,
            qty=item.qty,
        ))

    db.commit()

    return OrderResponse(
        id=order_id,
        customer_id=order_data.customer_id,
        salesman_id=str(current_user.id),
        status="pending",
        notes=order_data.notes,
        created_at=now,
        updated_at=now,
        items=item_rows,
    )


@router.get("/", response_model=List[OrderResponse])
def get_my_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_orders_tables(db)
    offset = (page - 1) * page_size
    rows = db.execute(text("""
        SELECT * FROM orders
        WHERE salesman_id = :sid
        ORDER BY created_at DESC
        LIMIT :limit OFFSET :offset
    """), {"sid": str(current_user.id), "limit": page_size, "offset": offset}).mappings().all()

    orders = []
    for row in rows:
        items_rows = db.execute(text("""
            SELECT * FROM order_items WHERE order_id = :oid
        """), {"oid": row["id"]}).mappings().all()
        items = [OrderItemResponse(**dict(i)) for i in items_rows]
        orders.append(OrderResponse(
            id=row["id"],
            customer_id=row["customer_id"],
            salesman_id=row["salesman_id"],
            status=row["status"],
            notes=row.get("notes"),
            created_at=row["created_at"],
            updated_at=row.get("updated_at"),
            items=items,
        ))
    return orders


@router.get("/customer/{customer_id}", response_model=List[OrderResponse])
def get_orders_for_customer(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_orders_tables(db)
    rows = db.execute(text("""
        SELECT * FROM orders
        WHERE customer_id = :cid AND salesman_id = :sid
        ORDER BY created_at DESC
    """), {"cid": customer_id, "sid": str(current_user.id)}).mappings().all()

    orders = []
    for row in rows:
        items_rows = db.execute(text("""
            SELECT * FROM order_items WHERE order_id = :oid
        """), {"oid": row["id"]}).mappings().all()
        items = [OrderItemResponse(**dict(i)) for i in items_rows]
        orders.append(OrderResponse(
            id=row["id"],
            customer_id=row["customer_id"],
            salesman_id=row["salesman_id"],
            status=row["status"],
            notes=row.get("notes"),
            created_at=row["created_at"],
            updated_at=row.get("updated_at"),
            items=items,
        ))
    return orders


@router.patch("/{order_id}/status")
def update_order_status(
    order_id: str,
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_orders_tables(db)
    new_status = body.get("status", "pending")
    db.execute(text("""
        UPDATE orders SET status = :status, updated_at = :now
        WHERE id = :id AND salesman_id = :sid
    """), {"status": new_status, "now": datetime.utcnow(), "id": order_id, "sid": str(current_user.id)})
    db.commit()
    return {"id": order_id, "status": new_status}
