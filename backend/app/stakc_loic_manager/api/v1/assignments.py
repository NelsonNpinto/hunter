from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import date, datetime
import uuid

from ...core.activity_logger import _dt, _log
from ...core.database import get_db
from ...schemas import HunterAssignmentReq
from ... import models

router = APIRouter()


@router.get("")
def list_assignments(
    hunter_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    is_current: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    q = db.query(models.PartyAssignment)
    if hunter_id:
        q = q.filter(models.PartyAssignment.hunter_id == hunter_id)
    if entity_type and entity_type.upper() == "TERRITORY":
        q = q.filter(models.PartyAssignment.territory_id.isnot(None))
    if entity_id:
        q = q.filter(models.PartyAssignment.territory_id == entity_id)
    if is_current is not None:
        q = q.filter(models.PartyAssignment.is_current == ('YES' if is_current else 'NO'))

    return [{
        "assignment_id": a.assignment_id,
        "hunter_id": a.hunter_id,
        "territory_id": a.territory_id,
        "entity_type": "TERRITORY" if a.territory_id else "PARTY",
        "entity_id": a.territory_id or a.party_id,
        "assignment_mode": (a.role_type or "EXCLUSIVE").upper(),
        "is_current": a.is_current,
        "effective_from": _dt(a.assigned_from),
        "effective_to": _dt(a.assigned_to),
        "reason": a.reason,
    } for a in q.order_by(models.PartyAssignment.created_at.desc()).all()]


@router.post("", status_code=201)
def create_assignment(req: HunterAssignmentReq, db: Session = Depends(get_db)):
    if req.entity_type.upper() != "TERRITORY":
        raise HTTPException(400, "Only TERRITORY assignments are currently supported")

    hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == req.hunter_id).first()
    territory = db.query(models.Territory).filter(models.Territory.territory_id == req.entity_id).first()
    if not hunter:
        raise HTTPException(404, "Hunter not found")
    if not territory:
        raise HTTPException(404, "Territory not found")

    mode = (req.assignment_mode or "EXCLUSIVE").upper()
    existing_exclusive = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.territory_id == req.entity_id,
        models.PartyAssignment.is_current == 'YES',
        models.PartyAssignment.assigned_to.is_(None),
        models.PartyAssignment.role_type == "EXCLUSIVE"
    ).first()
    if mode == "EXCLUSIVE" and existing_exclusive:
        raise HTTPException(400, "An active EXCLUSIVE assignment already exists for this territory")

    assignment_id = f"PA-{uuid.uuid4().hex[:8].upper()}"
    assignment = models.PartyAssignment(
        assignment_id=assignment_id,
        hunter_id=req.hunter_id,
        territory_id=req.entity_id,
        role_type=mode,
        assigned_from=date.fromisoformat(req.effective_from),
        is_current='YES',
        reason=req.reason,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(assignment)

    if mode == "EXCLUSIVE":
        territory.primary_hunter = req.hunter_id

    _log(
        db,
        "TERRITORY",
        req.entity_id,
        "ASSIGNED",
        new_val=f"{hunter.name} ({mode})",
        note=req.reason,
        related_entity_type="HUNTER",
        related_entity_id=req.hunter_id,
    )
    db.commit()
    return {"message": "Assignment created", "assignment_id": assignment_id}


@router.delete("/{assignment_id}")
def end_assignment(
    assignment_id: str,
    reason: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    a = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.assignment_id == assignment_id
    ).first()
    if not a:
        raise HTTPException(404, "Assignment not found")

    a.is_current = 'NO'
    a.assigned_to = date.today()
    a.updated_at = datetime.utcnow()

    territory = None
    if a.territory_id:
        territory = db.query(models.Territory).filter(models.Territory.territory_id == a.territory_id).first()
        if territory and territory.primary_hunter == a.hunter_id:
            territory.primary_hunter = None

    _log(
        db,
        "TERRITORY" if a.territory_id else "PARTY",
        a.territory_id or a.party_id,
        "UNASSIGNED",
        old_val=a.hunter_id,
        note=reason or "Assignment ended",
    )
    db.commit()
    return {"message": "Assignment ended"}
