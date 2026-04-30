from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import MetaData, Table, func, select
from sqlalchemy.exc import NoSuchTableError
from sqlalchemy.orm import Session
from app.huter_app.core.database import get_db

router = APIRouter()

# @router.put("/recalculate_price")
# def recalculate_price(
# )
