from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.huter_app.core.database import get_db
from app.huter_app.models.users import Hunter, Manager, User
from app.huter_app.schemas.role_schemas import (
    HunterCreate,
    HunterResponse,
    ManagerCreate,
    ManagerResponse,
)
from app.huter_app.api.v1.auth import get_current_user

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
    payload: ManagerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = db.query(Manager).filter(Manager.manager_id == payload.manager_id).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manager already exists")

    manager = Manager(**payload.model_dump())
    db.add(manager)
    db.commit()
    db.refresh(manager)
    return manager


@router.get("/hunters", response_model=List[HunterResponse])
def get_hunters(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Hunter).all()


@router.post("/hunters", response_model=HunterResponse)
def create_hunter(
    payload: HunterCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = db.query(Hunter).filter(Hunter.hunter_id == payload.hunter_id).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Hunter already exists")

    hunter = Hunter(**payload.model_dump())
    db.add(hunter)
    db.commit()
    db.refresh(hunter)
    return hunter



@router.get("/managers/{manager_id}/hunters", response_model=List[HunterResponse])
def get_manager_hunters(
    manager_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager = db.query(Manager).filter(Manager.manager_id == manager_id).first()
    if not manager:
        raise HTTPException(status_code=404, detail="Manager not found")

    return manager.hunters
