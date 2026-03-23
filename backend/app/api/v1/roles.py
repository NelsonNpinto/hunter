from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid

from app.core.database import get_db
from app.models.users import User, UserRole, SuperAdmin, Admin, Manager, SalesMan
from app.schemas.role_schemas import (
    SuperAdminResponse, AdminResponse, ManagerResponse, SalesManResponse,
    SuperAdminCreate, AdminCreate, ManagerCreate, SalesManCreate
)
from app.schemas.user_schemas import UserCreate, UserResponse
from app.api.v1.auth import get_current_user

router = APIRouter()


# SuperAdmin endpoints
@router.get("/superadmins", response_model=List[SuperAdminResponse])
def get_superadmins(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(SuperAdmin).all()


@router.post("/superadmins", response_model=SuperAdminResponse)
def create_superadmin(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Create base user
    user = User(
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        email=user_data.email,
        password=user_data.password,  # Hash this in real implementation
        role=UserRole.superadmin
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create superadmin profile
    superadmin = SuperAdmin(id=user.id)
    db.add(superadmin)
    db.commit()
    db.refresh(superadmin)
    
    return superadmin


# Admin endpoints
@router.get("/admins", response_model=List[AdminResponse])
def get_admins(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Admin).all()


@router.post("/admins", response_model=AdminResponse)
def create_admin(
    user_data: UserCreate,
    profile_data: AdminCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Create base user
    user = User(
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        email=user_data.email,
        password=user_data.password,
        role=UserRole.admin
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create admin profile
    admin = Admin(
        id=user.id,
        created_by_id=profile_data.created_by_id
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    
    return admin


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
    profile_data: ManagerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Create base user
    user = User(
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        email=user_data.email,
        password=user_data.password,
        role=UserRole.manager
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create manager profile
    manager = Manager(
        id=user.id,
        created_by_id=profile_data.created_by_id
    )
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
        password=user_data.password,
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


# Relationship endpoints
@router.get("/admins/{admin_id}/managers", response_model=List[ManagerResponse])
def get_admin_managers(
    admin_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    admin = db.query(Admin).filter(Admin.id == admin_id).first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    
    return admin.created_managers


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
