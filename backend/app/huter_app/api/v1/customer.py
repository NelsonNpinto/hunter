from fastapi import APIRouter, Depends, HTTPException, Query
from math import ceil
from sqlalchemy import MetaData, Table, func, select
from sqlalchemy.orm import Session
from typing import List

from app.huter_app.core.database import get_db
from app.huter_app.schemas.customer_schema import CustomerCreate, CustomerResponse, CustomerUpdate

router = APIRouter()

@router.get("/customers", response_model=List[CustomerResponse])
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
    customers = [CustomerResponse(**dict(row)) for row in result]
    return customers


@router.post("/customers", response_model=CustomerResponse)
def create_customer(
    customer_data: CustomerCreate,
    db: Session = Depends(get_db),
):
    table = Table("customer_master", MetaData(), autoload_with=db.get_bind())
    
    # Generate customer_id (you might want to implement a better ID generation logic)
    import uuid
    customer_id = f"C{str(uuid.uuid4())[:8].upper()}"
    
    # Insert customer data
    insert_data = {
        "customer_id": customer_id,
        **customer_data.dict(),
        "outstanding_balance": 0,
        "status": "ACTIVE"
    }
    
    db.execute(table.insert().values(**insert_data))
    db.commit()
    
    # Retrieve the created customer
    result = db.execute(select(table).where(table.c.customer_id == customer_id)).mappings().first()
    return CustomerResponse(**dict(result))


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    db: Session = Depends(get_db),
):
    table = Table("customer_master", MetaData(), autoload_with=db.get_bind())
    result = db.execute(select(table).where(table.c.customer_id == customer_id)).mappings().first()
    
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return CustomerResponse(**dict(result))


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    customer_update: CustomerUpdate,
    db: Session = Depends(get_db),
):
    table = Table("customer_master", MetaData(), autoload_with=db.get_bind())
    
    # Check if customer exists
    existing = db.execute(select(table).where(table.c.customer_id == customer_id)).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Update customer
    update_data = customer_update.dict(exclude_unset=True)
    if update_data:
        db.execute(table.update().where(table.c.customer_id == customer_id).values(**update_data))
        db.commit()
    
    # Retrieve updated customer
    result = db.execute(select(table).where(table.c.customer_id == customer_id)).mappings().first()
    return CustomerResponse(**dict(result))


@router.delete("/customers/{customer_id}")
def delete_customer(
    customer_id: str,
    db: Session = Depends(get_db),
):
    table = Table("customer_master", MetaData(), autoload_with=db.get_bind())
    
    # Check if customer exists
    existing = db.execute(select(table).where(table.c.customer_id == customer_id)).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Delete customer
    db.execute(table.delete().where(table.c.customer_id == customer_id))
    db.commit()
    
    return {"message": "Customer deleted successfully"}

