from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid

from app.core.database import get_db
from app.core.security import hash_password
from app.models.users import User, UserRole, Manager, SalesMan
from app.schemas.role_schemas import (
    ManagerResponse, SalesManResponse,
    ManagerCreate, SalesManCreate
)
from app.schemas.user_schemas import UserCreate, UserResponse
from app.api.v1.auth import get_current_user

router = APIRouter()



# Manager endpoints
@router.get("/managers", response_model=List[ManagerResponse])
def get_managers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Manager).all()


@router.post("/managers", response_model=ManagerResponse)
def create_manager(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Create base user
    user = User(
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        email=user_data.email,
        password=hash_password(user_data.password),
        role=UserRole.manager
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create manager profile
    manager = Manager(id=user.id)
    db.add(manager)
    db.commit()
    db.refresh(manager)
    
    return manager


# SalesMan endpoints
@router.get("/sales-men", response_model=List[SalesManResponse])
def get_sales_men(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(SalesMan).all()


@router.post("/sales-men", response_model=SalesManResponse)
def create_sales_man(
    user_data: UserCreate,
    profile_data: SalesManCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Create base user
    user = User(
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        email=user_data.email,
        password=hash_password(user_data.password),
        role=UserRole.sales_man
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create sales profile
    sales = SalesMan(
        id=user.id,
        manager_id=profile_data.manager_id
    )
    db.add(sales)
    db.commit()
    db.refresh(sales)
    
    return sales



@router.delete("/sales-men/{salesman_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_sales_man(
    salesman_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    manager = db.query(Manager).filter(Manager.id == current_user.id).first()
    if not manager:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only managers can delete sales men")

    sales = db.query(SalesMan).filter(SalesMan.id == salesman_id).first()
    if not sales:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sales man not found")

    if sales.manager_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only delete your own sales men")

    user = db.query(User).filter(User.id == salesman_id).first()
    db.delete(sales)
    db.flush()
    if user:
        db.delete(user)
    db.commit()


@router.get("/managers/{manager_id}/sales-team", response_model=List[SalesManResponse])
def get_manager_sales_team(
    manager_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    manager = db.query(Manager).filter(Manager.id == manager_id).first()
    if not manager:
        raise HTTPException(status_code=404, detail="Manager not found")
    
    return manager.sales_team
