"""
Lead management endpoints.

Routes (all prefixed /api/v1/manager/leads):
  GET  /                     — list leads (filtered, paginated)
  GET  /pipeline-summary     — stage counts + estimated values
  GET  /stale                — leads needing attention
  GET  /{party_id}           — full lead detail + tabs
  PUT  /{party_id}/assign    — assign hunter to lead
  PUT  /{party_id}/reassign  — reassign to different hunter
  PUT  /{party_id}/stage     — change lead stage

NOTE: Static routes (/pipeline-summary, /stale) are defined BEFORE /{party_id}
so FastAPI matches them first.
"""

from datetime import datetime, date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.manager import Manager
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.assignment import PartyAssignment
from app.stakc_loic_manager.models.audit import (
    ActivityLog, PartyStageHistory, ManagerNote,
)
from app.stakc_loic_manager.models.visit import VisitLog
from app.stakc_loic_manager.schemas.party_schemas import (
    PartyListResponse,
    PartyDetailResponse,
    PaginatedPartyResponse,
    PipelineStageSummary,
    PartyAssignRequest,
    PartyReassignRequest,
    PartyStageChangeRequest,
    PartyUpdateRequest,
    NoteItem,
    ActivityLogItem,
    StageHistoryItem,
    VisitLogItem,
    AssignmentHistoryItem,
)

router = APIRouter()

ACTIVE_STAGES = [
    "ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION"
]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _scope_filter(manager_id: Optional[str], db: Session):
    """Return SQLAlchemy filter expression for manager scope on party_master."""
    if not manager_id:
        return None  # ADMIN — no restriction
    territory_ids = [
        t[0] for t in
        db.query(Territory.territory_id)
          .filter(Territory.manager_id == manager_id)
          .all()
    ]
    return or_(
        PartyMaster.assigned_manager_id == manager_id,
        and_(
            PartyMaster.stage == "UNASSIGNED",
            PartyMaster.territory_id.in_(territory_ids) if territory_ids else False,
        ),
    )


def _generate_assignment_id(db: Session) -> str:
    """Generate next sequential ASG-XXXX id."""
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


def _log_activity(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    actor: User,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
    field_changed: Optional[str] = None,
    note: Optional[str] = None,
    related_entity_type: Optional[str] = None,
    related_entity_id: Optional[str] = None,
):
    log = ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor.user_id,
        actor_role=actor.user_role or "",
        actor_name=actor.full_name or actor.username or "",
        old_value=old_value,
        new_value=new_value,
        field_changed=field_changed,
        note=note,
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
        timestamp=datetime.utcnow(),
    )
    db.add(log)


def _row_to_party_list(party: PartyMaster, hunter_name: Optional[str]) -> PartyListResponse:
    return PartyListResponse(
        party_id=party.party_id,
        party_name=party.party_name,
        party_type=party.party_type,
        city=party.city,
        area=party.area,
        stage=party.stage,
        priority=party.priority,
        assigned_hunter_id=party.assigned_hunter_id,
        hunter_name=hunter_name,
        source=party.source,
        interest_category=party.interest_category,
        last_activity_at=party.last_activity_at,
        created_at=party.created_at,
    )


# ---------------------------------------------------------------------------
# GET /pipeline-summary  (MUST be before /{party_id})
# ---------------------------------------------------------------------------

@router.get("/pipeline-summary", response_model=list[PipelineStageSummary])
def get_pipeline_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Stage counts + total estimated value for the pipeline funnel chart."""
    manager_id = get_manager_id(current_user)
    q = db.query(PartyMaster)
    sf = _scope_filter(manager_id, db)
    if sf is not None:
        q = q.filter(sf)

    rows = (
        q.with_entities(
            PartyMaster.stage,
            func.count(PartyMaster.party_id).label("cnt"),
            func.coalesce(func.sum(PartyMaster.estimated_order_value), 0.0).label("total_val"),
        )
        .group_by(PartyMaster.stage)
        .all()
    )
    return [
        PipelineStageSummary(
            stage=r.stage or "UNKNOWN",
            count=r.cnt,
            total_estimated_value=float(r.total_val or 0),
        )
        for r in rows
    ]


# ---------------------------------------------------------------------------
# GET /stale  (MUST be before /{party_id})
# ---------------------------------------------------------------------------

@router.get("/stale", response_model=PaginatedPartyResponse)
def get_stale_leads(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Leads with no activity in the last 7 days, sorted most-stale first."""
    manager_id = get_manager_id(current_user)
    stale_cutoff = datetime.utcnow() - __import__("datetime").timedelta(days=7)

    q = db.query(PartyMaster)
    sf = _scope_filter(manager_id, db)
    if sf is not None:
        q = q.filter(sf)

    q = q.filter(
        PartyMaster.last_activity_at < stale_cutoff,
        PartyMaster.stage.in_(ACTIVE_STAGES),
    )
    total = q.count()

    rows = (
        q.outerjoin(Hunter, Hunter.hunter_id == PartyMaster.assigned_hunter_id)
         .with_entities(PartyMaster, Hunter.name.label("hunter_name"))
         .order_by(PartyMaster.last_activity_at.asc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [_row_to_party_list(p, hn) for p, hn in rows]
    return PaginatedPartyResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /  — list leads
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedPartyResponse)
def list_leads(
    stage: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    hunter_id: Optional[str] = Query(None),
    territory_id: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(PartyMaster)

    # Manager scope
    sf = _scope_filter(manager_id, db)
    if sf is not None:
        q = q.filter(sf)

    # Optional filters
    if stage:
        q = q.filter(PartyMaster.stage == stage)
    if priority:
        q = q.filter(PartyMaster.priority == priority)
    if hunter_id:
        q = q.filter(PartyMaster.assigned_hunter_id == hunter_id)
    if territory_id:
        q = q.filter(PartyMaster.territory_id == territory_id)
    if city:
        q = q.filter(PartyMaster.city.ilike(f"%{city}%"))
    if search:
        q = q.filter(
            or_(
                PartyMaster.party_name.ilike(f"%{search}%"),
                PartyMaster.party_code.ilike(f"%{search}%"),
                PartyMaster.contact_person.ilike(f"%{search}%"),
                PartyMaster.phone.ilike(f"%{search}%"),
            )
        )

    total = q.count()
    rows = (
        q.outerjoin(Hunter, Hunter.hunter_id == PartyMaster.assigned_hunter_id)
         .with_entities(PartyMaster, Hunter.name.label("hunter_name"))
         .order_by(PartyMaster.created_at.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [_row_to_party_list(p, hn) for p, hn in rows]
    return PaginatedPartyResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{party_id}  — full lead detail
# ---------------------------------------------------------------------------

@router.get("/{party_id}", response_model=PartyDetailResponse)
def get_lead_detail(
    party_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    party = db.query(PartyMaster).filter(PartyMaster.party_id == party_id).first()
    if not party:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")

    # Joined names
    hunter = (
        db.query(Hunter).filter(Hunter.hunter_id == party.assigned_hunter_id).first()
        if party.assigned_hunter_id else None
    )
    territory = (
        db.query(Territory).filter(Territory.territory_id == party.territory_id).first()
        if party.territory_id else None
    )
    manager = (
        db.query(Manager).filter(Manager.manager_id == party.assigned_manager_id).first()
        if party.assigned_manager_id else None
    )

    # Notes
    note_rows = (
        db.query(ManagerNote)
          .filter(ManagerNote.entity_type == "PARTY", ManagerNote.entity_id == party_id)
          .order_by(ManagerNote.created_at.desc())
          .all()
    )
    notes = [
        NoteItem(
            note_id=n.note_id,
            note_type=n.note_type,
            note_text=n.note_text,
            is_private=n.is_private,
            created_by_name=n.created_by_name,
            created_at=n.created_at,
        )
        for n in note_rows
    ]

    # Activity log
    activity_rows = (
        db.query(ActivityLog)
          .filter(ActivityLog.entity_type == "PARTY", ActivityLog.entity_id == party_id)
          .order_by(ActivityLog.timestamp.desc())
          .limit(50)
          .all()
    )
    activity_log = [
        ActivityLogItem(
            activity_id=a.activity_id,
            action=a.action,
            actor_name=a.actor_name,
            actor_role=a.actor_role,
            old_value=a.old_value,
            new_value=a.new_value,
            field_changed=a.field_changed,
            note=a.note,
            timestamp=a.timestamp,
        )
        for a in activity_rows
    ]

    # Stage history
    stage_rows = (
        db.query(PartyStageHistory)
          .filter(PartyStageHistory.party_id == party_id)
          .order_by(PartyStageHistory.transitioned_at.desc())
          .all()
    )
    stage_history = [
        StageHistoryItem(
            id=s.id,
            from_stage=s.from_stage,
            to_stage=s.to_stage,
            changed_by=s.changed_by,
            changed_by_role=s.changed_by_role,
            transitioned_at=s.transitioned_at,
        )
        for s in stage_rows
    ]

    # Visit log
    visit_rows = (
        db.query(VisitLog)
          .filter(VisitLog.party_id == party_id)
          .order_by(VisitLog.visit_date.desc())
          .limit(20)
          .all()
    )
    visit_log = [
        VisitLogItem(
            visit_id=v.visit_id,
            visit_date=v.visit_date,
            visit_type=v.visit_type,
            outcome=v.outcome,
            remarks=v.remarks,
            next_followup_date=v.next_followup_date,
        )
        for v in visit_rows
    ]

    # Assignment history
    assign_rows = (
        db.query(PartyAssignment)
          .filter(PartyAssignment.party_id == party_id)
          .order_by(PartyAssignment.assigned_from.desc())
          .all()
    )
    assignment_history = [
        AssignmentHistoryItem(
            assignment_id=a.assignment_id,
            hunter_id=a.hunter_id,
            role_type=a.role_type,
            assigned_from=a.assigned_from,
            assigned_to=a.assigned_to,
            is_current=a.is_current,
            reason=a.reason,
        )
        for a in assign_rows
    ]

    return PartyDetailResponse(
        party_id=party.party_id,
        party_name=party.party_name,
        party_type=party.party_type,
        city=party.city,
        area=party.area,
        stage=party.stage,
        priority=party.priority,
        assigned_hunter_id=party.assigned_hunter_id,
        hunter_name=hunter.name if hunter else None,
        source=party.source,
        interest_category=party.interest_category,
        last_activity_at=party.last_activity_at,
        created_at=party.created_at,
        contact_person=party.contact_person,
        phone=party.phone,
        email=party.email,
        address=party.address,
        state=party.state,
        gst_number=party.gst_number,
        credit_limit=party.credit_limit,
        territory_id=party.territory_id,
        territory_name=territory.name if territory else None,
        assigned_manager_id=party.assigned_manager_id,
        manager_name=manager.manager_name if manager else None,
        converted_at=party.converted_at,
        converted_customer_id=party.converted_customer_id,
        converted_order_id=party.converted_order_id,
        lost_reason=party.lost_reason,
        notes=notes,
        activity_log=activity_log,
        stage_history=stage_history,
        visit_log=visit_log,
        assignment_history=assignment_history,
    )


# ---------------------------------------------------------------------------
# PUT /{party_id}/assign
# ---------------------------------------------------------------------------

@router.put("/{party_id}/assign")
def assign_lead(
    party_id: str,
    body: PartyAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    party = db.query(PartyMaster).filter(PartyMaster.party_id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Lead not found")
    if party.stage != "UNASSIGNED":
        raise HTTPException(
            status_code=400,
            detail=f"Lead is in '{party.stage}' stage. Only UNASSIGNED leads can be assigned.",
        )

    hunter = db.query(Hunter).filter(Hunter.hunter_id == body.hunter_id).first()
    if not hunter:
        raise HTTPException(status_code=404, detail="Hunter not found")
    if not hunter.status:
        raise HTTPException(status_code=400, detail="Hunter is not active")
    if hunter.availability_status not in ("AVAILABLE", "ON_FIELD"):
        raise HTTPException(
            status_code=400,
            detail=f"Hunter availability is '{hunter.availability_status}'. Must be AVAILABLE or ON_FIELD.",
        )
    if hunter.capacity and hunter.current_lead_count is not None:
        if hunter.current_lead_count >= hunter.capacity:
            raise HTTPException(
                status_code=400,
                detail=f"Hunter is at full capacity ({hunter.current_lead_count}/{hunter.capacity})",
            )

    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()
    today = now.date()

    # 1. Update party_master
    old_stage = party.stage
    party.assigned_hunter_id = hunter.hunter_id
    party.stage = "ASSIGNED"
    party.last_activity_at = now
    if manager_id:
        party.assigned_manager_id = manager_id
    if body.priority:
        party.priority = body.priority

    # 2. Update hunter lead count
    hunter.current_lead_count = (hunter.current_lead_count or 0) + 1

    # 3. Insert party_assignment
    assignment_id = _generate_assignment_id(db)
    new_assignment = PartyAssignment(
        assignment_id=assignment_id,
        party_id=party_id,
        hunter_id=hunter.hunter_id,
        manager_id=manager_id,
        territory_id=party.territory_id,
        role_type="PRIMARY",
        assigned_from=today,
        is_current="YES",
        reason=body.notes,
        reassigned_by=current_user.user_id,
    )
    db.add(new_assignment)

    # 4. Insert party_stage_history
    db.add(PartyStageHistory(
        party_id=party_id,
        from_stage=old_stage,
        to_stage="ASSIGNED",
        changed_by=current_user.user_id,
        changed_by_role=current_user.user_role or "",
        transitioned_at=now,
    ))

    # 5. Insert activity_log
    _log_activity(
        db, "PARTY", party_id, "ASSIGNED", current_user,
        old_value=old_stage, new_value="ASSIGNED",
        field_changed="stage",
        note=f"Assigned to hunter {hunter.name} ({hunter.hunter_id})",
        related_entity_type="HUNTER", related_entity_id=hunter.hunter_id,
    )

    # 6. Update territory active_lead_count
    if party.territory_id:
        territory = db.query(Territory).filter(Territory.territory_id == party.territory_id).first()
        if territory:
            territory.active_lead_count = (territory.active_lead_count or 0) + 1

    db.commit()
    return {"message": "Lead assigned successfully", "assignment_id": assignment_id}


# ---------------------------------------------------------------------------
# PUT /{party_id}/reassign
# ---------------------------------------------------------------------------

@router.put("/{party_id}/reassign")
def reassign_lead(
    party_id: str,
    body: PartyReassignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    party = db.query(PartyMaster).filter(PartyMaster.party_id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Lead not found")
    if not party.assigned_hunter_id:
        raise HTTPException(status_code=400, detail="Lead has no current assigned hunter")

    new_hunter = db.query(Hunter).filter(Hunter.hunter_id == body.new_hunter_id).first()
    if not new_hunter:
        raise HTTPException(status_code=404, detail="New hunter not found")
    if not new_hunter.status:
        raise HTTPException(status_code=400, detail="New hunter is not active")
    if new_hunter.availability_status not in ("AVAILABLE", "ON_FIELD"):
        raise HTTPException(
            status_code=400,
            detail=f"New hunter availability is '{new_hunter.availability_status}'",
        )

    old_hunter_id = party.assigned_hunter_id
    now = datetime.utcnow()
    today = now.date()

    # 1. End current assignment
    current_assign = (
        db.query(PartyAssignment)
          .filter(PartyAssignment.party_id == party_id, PartyAssignment.is_current == "YES")
          .first()
    )
    if current_assign:
        current_assign.is_current = "NO"
        current_assign.assigned_to = today

    # 2. Create new assignment
    new_assignment_id = _generate_assignment_id(db)
    db.add(PartyAssignment(
        assignment_id=new_assignment_id,
        party_id=party_id,
        hunter_id=new_hunter.hunter_id,
        manager_id=get_manager_id(current_user),
        territory_id=party.territory_id,
        role_type="PRIMARY",
        assigned_from=today,
        is_current="YES",
        reason=body.reason,
        reassigned_by=current_user.user_id,
    ))

    # 3. Update party_master
    party.assigned_hunter_id = new_hunter.hunter_id
    party.last_activity_at = now

    # 4. Decrement old hunter lead count
    old_hunter = db.query(Hunter).filter(Hunter.hunter_id == old_hunter_id).first()
    if old_hunter and old_hunter.current_lead_count:
        old_hunter.current_lead_count = max(0, old_hunter.current_lead_count - 1)

    # 5. Increment new hunter lead count
    new_hunter.current_lead_count = (new_hunter.current_lead_count or 0) + 1

    # 6. Log activity
    _log_activity(
        db, "PARTY", party_id, "REASSIGNED", current_user,
        old_value=old_hunter_id, new_value=new_hunter.hunter_id,
        field_changed="assigned_hunter_id",
        note=body.reason,
    )

    db.commit()
    return {"message": "Lead reassigned successfully", "new_assignment_id": new_assignment_id}


# ---------------------------------------------------------------------------
# PUT /{party_id}/stage
# ---------------------------------------------------------------------------

@router.put("/{party_id}/stage")
def change_lead_stage(
    party_id: str,
    body: PartyStageChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    party = db.query(PartyMaster).filter(PartyMaster.party_id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Lead not found")

    old_stage = party.stage
    now = datetime.utcnow()

    # 1. Update party stage
    party.stage = body.new_stage
    party.last_activity_at = now

    # 2. Handle CONVERTED
    if body.new_stage == "CONVERTED":
        party.converted_at = now

    # 3. Handle LOST
    if body.new_stage == "LOST" and body.reason:
        party.lost_reason = body.reason

    # 4. Insert stage history
    db.add(PartyStageHistory(
        party_id=party_id,
        from_stage=old_stage,
        to_stage=body.new_stage,
        changed_by=current_user.user_id,
        changed_by_role=current_user.user_role or "",
        transitioned_at=now,
    ))

    # 5. Log activity
    _log_activity(
        db, "PARTY", party_id, "STAGE_CHANGED", current_user,
        old_value=old_stage, new_value=body.new_stage,
        field_changed="stage",
        note=body.reason,
    )

    # 6. If CONVERTED or LOST — release from hunter's count
    if body.new_stage in ("CONVERTED", "LOST") and party.assigned_hunter_id:
        hunter = db.query(Hunter).filter(Hunter.hunter_id == party.assigned_hunter_id).first()
        if hunter and hunter.current_lead_count:
            hunter.current_lead_count = max(0, hunter.current_lead_count - 1)

        # End current assignment
        current_assign = (
            db.query(PartyAssignment)
              .filter(PartyAssignment.party_id == party_id, PartyAssignment.is_current == "YES")
              .first()
        )
        if current_assign:
            current_assign.is_current = "NO"
            current_assign.assigned_to = now.date()

    db.commit()
    return {"message": f"Lead stage changed to {body.new_stage}"}
