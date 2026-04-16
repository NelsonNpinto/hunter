"""
Party assignment management endpoints.

Routes (prefix /api/v1/manager/assignments):
  GET  /                        — list assignments (filtered, paginated)
  POST /                        — create new assignment
  PUT  /{assignment_id}/end     — end an active assignment
"""

from datetime import datetime, date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.assignment import PartyAssignment
from app.stakc_loic_manager.models.audit import ActivityLog
from app.stakc_loic_manager.schemas.assignment_schemas import (
    AssignmentListResponse,
    PaginatedAssignmentResponse,
    AssignmentCreateRequest,
    EndAssignmentRequest,
)

router = APIRouter()


def _log_activity(db, entity_type, entity_id, action, actor, note=None):
    db.add(ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor.user_id,
        actor_role=actor.user_role or "",
        actor_name=actor.full_name or actor.username or "",
        note=note,
        timestamp=datetime.utcnow(),
    ))


def _generate_assignment_id(db: Session) -> str:
    last = (
        db.query(PartyAssignment.assignment_id)
          .order_by(PartyAssignment.assignment_id.desc())
          .first()
    )
    if last and last[0] and last[0].startswith("ASG-"):
        try:
            num = int(last[0].split("-")[1]) + 1
        except (IndexError, ValueError):
            num = 1
    else:
        num = 1
    return f"ASG-{num:04d}"


# ---------------------------------------------------------------------------
# GET /  — list assignments
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedAssignmentResponse)
def list_assignments(
    hunter_id: Optional[str] = Query(None),
    territory_id: Optional[str] = Query(None),
    is_current: Optional[str] = Query(None),  # 'YES' or 'NO'
    party_id: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(PartyAssignment)

    if hunter_id:
        q = q.filter(PartyAssignment.hunter_id == hunter_id)
    if territory_id:
        q = q.filter(PartyAssignment.territory_id == territory_id)
    if is_current:
        q = q.filter(PartyAssignment.is_current == is_current.upper())
    if party_id:
        q = q.filter(PartyAssignment.party_id == party_id)

    total = q.count()
    rows = (
        q.outerjoin(Hunter, Hunter.hunter_id == PartyAssignment.hunter_id)
         .outerjoin(PartyMaster, PartyMaster.party_id == PartyAssignment.party_id)
         .outerjoin(Territory, Territory.territory_id == PartyAssignment.territory_id)
         .with_entities(
             PartyAssignment,
             Hunter.name.label("hunter_name"),
             PartyMaster.party_name.label("party_name"),
             Territory.name.label("territory_name"),
         )
         .order_by(PartyAssignment.assigned_from.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [
        AssignmentListResponse(
            assignment_id=a.assignment_id,
            party_id=a.party_id,
            party_name=pn,
            hunter_id=a.hunter_id,
            hunter_name=hn,
            territory_id=a.territory_id,
            territory_name=tn,
            role_type=a.role_type,
            assigned_from=a.assigned_from,
            assigned_to=a.assigned_to,
            is_current=a.is_current,
            reason=a.reason,
            created_at=a.created_at,
        )
        for a, hn, pn, tn in rows
    ]
    return PaginatedAssignmentResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# POST /  — create new assignment
# ---------------------------------------------------------------------------

@router.post("/", status_code=201)
def create_assignment(
    body: AssignmentCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Validate hunter
    hunter = db.query(Hunter).filter(Hunter.hunter_id == body.hunter_id).first()
    if not hunter:
        raise HTTPException(status_code=404, detail="Hunter not found")
    if not hunter.status:
        raise HTTPException(status_code=400, detail="Hunter is not active")

    today = datetime.utcnow().date()
    manager_id = get_manager_id(current_user)

    # Check for conflicts — if PRIMARY assignment already exists for same party/territory
    if body.role_type == "PRIMARY":
        conflict_q = db.query(PartyAssignment).filter(
            PartyAssignment.is_current == "YES",
            PartyAssignment.role_type == "PRIMARY",
        )
        if body.party_id:
            conflict_q = conflict_q.filter(PartyAssignment.party_id == body.party_id)
        if body.territory_id:
            conflict_q = conflict_q.filter(PartyAssignment.territory_id == body.territory_id)
        existing = conflict_q.first()
        if existing:
            # End the existing PRIMARY assignment
            existing.is_current = "NO"
            existing.assigned_to = today

    # Generate new assignment id
    assignment_id = _generate_assignment_id(db)

    new_assign = PartyAssignment(
        assignment_id=assignment_id,
        party_id=body.party_id,
        hunter_id=body.hunter_id,
        manager_id=manager_id,
        territory_id=body.territory_id,
        role_type=body.role_type,
        assigned_from=today,
        is_current="YES",
        reason=body.reason,
        reassigned_by=current_user.user_id,
    )
    db.add(new_assign)

    # Update party_master.assigned_hunter_id if party-level assignment
    if body.party_id:
        party = db.query(PartyMaster).filter(PartyMaster.party_id == body.party_id).first()
        if party:
            party.assigned_hunter_id = body.hunter_id
            party.last_activity_at = datetime.utcnow()

    # Log activity
    note = f"Assignment {assignment_id} created: hunter {hunter.name}, role {body.role_type}"
    _log_activity(db, "ASSIGNMENT", assignment_id, "CREATED", current_user, note=note)

    db.commit()
    return {"message": "Assignment created", "assignment_id": assignment_id}


# ---------------------------------------------------------------------------
# PUT /{assignment_id}/end
# ---------------------------------------------------------------------------

@router.put("/{assignment_id}/end")
def end_assignment(
    assignment_id: str,
    body: EndAssignmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assignment = (
        db.query(PartyAssignment)
          .filter(PartyAssignment.assignment_id == assignment_id)
          .first()
    )
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if assignment.is_current == "NO":
        raise HTTPException(status_code=400, detail="Assignment is already inactive")

    assignment.is_current = "NO"
    assignment.assigned_to = datetime.utcnow().date()

    _log_activity(
        db, "ASSIGNMENT", assignment_id, "ENDED", current_user,
        note=body.reason,
    )

    db.commit()
    return {"message": "Assignment ended successfully"}
