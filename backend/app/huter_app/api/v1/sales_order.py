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





# @router.post("place_order")
# def place_order()
# pass