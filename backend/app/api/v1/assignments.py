from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid

from app.core.database import get_db
from app.models.users import User, SalesMan, Assignment
from app.schemas.role_schemas import AssignmentCreate, AssignmentResponse
from app.api.v1.auth import get_current_user

router = APIRouter()


@router.get("/assignments", response_model=List[AssignmentResponse])
def get_all_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Assignment).all()


@router.get("/sales-men/{salesman_id}/assignments", response_model=List[AssignmentResponse])
def get_salesman_assignments(
    salesman_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    salesman = db.query(SalesMan).filter(SalesMan.id == salesman_id).first()
    if not salesman:
        raise HTTPException(status_code=404, detail="Salesman not found")
    
    return salesman.assignments


@router.post("/assignments", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
def assign_store(
    assignment_data: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    salesman = db.query(SalesMan).filter(SalesMan.id == assignment_data.salesman_id).first()
    if not salesman:
        raise HTTPException(status_code=404, detail="Salesman not found")
    
    existing = db.query(Assignment).filter(
        Assignment.salesman_id == assignment_data.salesman_id,
        Assignment.customer_id == assignment_data.customer_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Store already assigned to this salesman")
    
    assignment = Assignment(
        salesman_id=assignment_data.salesman_id,
        customer_id=assignment_data.customer_id
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    
    return assignment


@router.delete("/assignments/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def unassign_store(
    assignment_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    db.delete(assignment)
    db.commit()
