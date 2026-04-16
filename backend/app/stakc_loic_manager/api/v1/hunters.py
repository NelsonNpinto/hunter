"""
Hunter management endpoints.

Routes (prefix /api/v1/manager/hunters):
  GET  /                          — list hunters under this manager
  GET  /{hunter_id}               — full hunter detail + tabs
  PUT  /{hunter_id}/availability  — update availability status
"""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.sales_order import SalesOrder
from app.stakc_loic_manager.models.visit import VisitLog
from app.stakc_loic_manager.models.audit import ActivityLog, ManagerNote
from app.stakc_loic_manager.schemas.hunter_schemas import (
    HunterListResponse,
    HunterDetailResponse,
    PaginatedHunterResponse,
    AssignedLeadItem,
    AssignedTerritoryItem,
    HunterRecentOrderItem,
    HunterRecentVisitItem,
    HunterPerformanceStats,
    UpdateAvailabilityRequest,
)
from app.stakc_loic_manager.schemas.party_schemas import ActivityLogItem, NoteItem

router = APIRouter()

ACTIVE_STAGES = [
    "ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION"
]


def _log_activity(db, entity_type, entity_id, action, actor, note=None, old_value=None, new_value=None):
    db.add(ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor.user_id,
        actor_role=actor.user_role or "",
        actor_name=actor.full_name or actor.username or "",
        old_value=old_value,
        new_value=new_value,
        note=note,
        timestamp=datetime.utcnow(),
    ))


# ---------------------------------------------------------------------------
# GET /  — list hunters
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedHunterResponse)
def list_hunters(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(Hunter)
    if manager_id:
        q = q.filter(Hunter.manager_id == manager_id)

    total = q.count()
    hunters = q.order_by(Hunter.name).offset(skip).limit(limit).all()

    items = [HunterListResponse(
        hunter_id=h.hunter_id,
        name=h.name,
        region=h.region,
        primary_city=h.primary_city,
        specialization=h.specialization,
        capacity=h.capacity,
        current_lead_count=h.current_lead_count,
        current_order_count=h.current_order_count,
        load_pct=h.load_pct,
        availability_status=h.availability_status,
        status=h.status,
        phone=h.phone,
        email=h.email,
        join_date=h.join_date,
        manager_id=h.manager_id,
    ) for h in hunters]

    return PaginatedHunterResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{hunter_id}  — full detail
# ---------------------------------------------------------------------------

@router.get("/{hunter_id}", response_model=HunterDetailResponse)
def get_hunter_detail(
    hunter_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    hunter = db.query(Hunter).filter(Hunter.hunter_id == hunter_id).first()
    if not hunter:
        raise HTTPException(status_code=404, detail="Hunter not found")

    # Optional manager scope check
    manager_id = get_manager_id(current_user)
    if manager_id and hunter.manager_id != manager_id:
        raise HTTPException(status_code=403, detail="Hunter is not in your scope")

    stale_cutoff = datetime.utcnow() - timedelta(days=7)

    # Assigned leads
    lead_rows = (
        db.query(PartyMaster)
          .filter(PartyMaster.assigned_hunter_id == hunter_id)
          .order_by(PartyMaster.last_activity_at.desc())
          .limit(50)
          .all()
    )
    assigned_leads = [
        AssignedLeadItem(
            party_id=p.party_id,
            party_name=p.party_name,
            stage=p.stage,
            priority=p.priority,
            city=p.city,
            last_activity_at=p.last_activity_at,
        )
        for p in lead_rows
    ]

    # Assigned territories (from territories table)
    assigned_territories = []
    primary_territories = (
        db.query(Territory)
          .filter(Territory.primary_hunter == hunter_id)
          .all()
    )
    for t in primary_territories:
        assigned_territories.append(AssignedTerritoryItem(
            territory_id=t.territory_id,
            name=t.name,
            city=t.city,
            region=t.region,
            role="primary",
        ))
    secondary_territories = (
        db.query(Territory)
          .filter(Territory.secondary_hunter == hunter_id)
          .all()
    )
    for t in secondary_territories:
        assigned_territories.append(AssignedTerritoryItem(
            territory_id=t.territory_id,
            name=t.name,
            city=t.city,
            region=t.region,
            role="secondary",
        ))

    # Recent orders
    order_rows = (
        db.query(SalesOrder)
          .filter(SalesOrder.hunter_id == hunter_id)
          .order_by(SalesOrder.submitted_at.desc())
          .limit(10)
          .all()
    )
    recent_orders = [
        HunterRecentOrderItem(
            so_id=o.so_id,
            order_date=o.order_date,
            status=o.status,
            total_amount=o.total_amount,
            order_type=o.order_type,
            submitted_at=o.submitted_at,
        )
        for o in order_rows
    ]

    # Recent visits
    visit_rows = (
        db.query(VisitLog)
          .filter(VisitLog.hunter_id == hunter_id)
          .order_by(VisitLog.visit_date.desc())
          .limit(10)
          .all()
    )
    recent_visits = [
        HunterRecentVisitItem(
            visit_id=v.visit_id,
            visit_date=v.visit_date,
            visit_type=v.visit_type,
            outcome=v.outcome,
            party_id=v.party_id,
            remarks=v.remarks,
        )
        for v in visit_rows
    ]

    # Activity log
    activity_rows = (
        db.query(ActivityLog)
          .filter(
              or_(
                  (ActivityLog.entity_type == "HUNTER") & (ActivityLog.entity_id == hunter_id),
                  ActivityLog.related_entity_id == hunter_id,
              )
          )
          .order_by(ActivityLog.timestamp.desc())
          .limit(20)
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

    # Manager notes
    note_rows = (
        db.query(ManagerNote)
          .filter(ManagerNote.entity_type == "HUNTER", ManagerNote.entity_id == hunter_id)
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

    # Performance stats
    total_leads = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.assigned_hunter_id == hunter_id)
          .scalar()
    ) or 0
    converted = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage == "CONVERTED")
          .scalar()
    ) or 0
    lost = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage == "LOST")
          .scalar()
    ) or 0
    stale_lead_count = (
        db.query(func.count(PartyMaster.party_id))
          .filter(
              PartyMaster.assigned_hunter_id == hunter_id,
              PartyMaster.stage.in_(ACTIVE_STAGES),
              PartyMaster.last_activity_at < stale_cutoff,
          )
          .scalar()
    ) or 0
    orders_submitted = (
        db.query(func.count(SalesOrder.so_id))
          .filter(SalesOrder.hunter_id == hunter_id)
          .scalar()
    ) or 0
    orders_approved = (
        db.query(func.count(SalesOrder.so_id))
          .filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "APPROVED")
          .scalar()
    ) or 0
    orders_rejected = (
        db.query(func.count(SalesOrder.so_id))
          .filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "REJECTED")
          .scalar()
    ) or 0
    total_order_value = (
        db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
          .filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "APPROVED")
          .scalar()
    ) or 0.0
    total_visits = (
        db.query(func.count(VisitLog.visit_id))
          .filter(VisitLog.hunter_id == hunter_id)
          .scalar()
    ) or 0

    performance = HunterPerformanceStats(
        total_leads=total_leads,
        converted=converted,
        lost=lost,
        stale_lead_count=stale_lead_count,
        conversion_rate=round(converted / total_leads * 100, 2) if total_leads > 0 else 0.0,
        total_order_value=float(total_order_value),
        orders_submitted=orders_submitted,
        orders_approved=orders_approved,
        orders_rejected=orders_rejected,
        avg_order_value=round(float(total_order_value) / orders_approved, 2) if orders_approved > 0 else 0.0,
        total_visits=total_visits,
    )

    return HunterDetailResponse(
        hunter_id=hunter.hunter_id,
        name=hunter.name,
        region=hunter.region,
        primary_city=hunter.primary_city,
        specialization=hunter.specialization,
        capacity=hunter.capacity,
        current_lead_count=hunter.current_lead_count,
        current_order_count=hunter.current_order_count,
        load_pct=hunter.load_pct,
        availability_status=hunter.availability_status,
        status=hunter.status,
        phone=hunter.phone,
        email=hunter.email,
        join_date=hunter.join_date,
        manager_id=hunter.manager_id,
        assigned_leads=assigned_leads,
        assigned_territories=assigned_territories,
        recent_orders=recent_orders,
        recent_visits=recent_visits,
        activity_log=activity_log,
        notes=notes,
        performance=performance,
    )


# ---------------------------------------------------------------------------
# PUT /{hunter_id}/availability
# ---------------------------------------------------------------------------

@router.put("/{hunter_id}/availability")
def update_availability(
    hunter_id: str,
    body: UpdateAvailabilityRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    hunter = db.query(Hunter).filter(Hunter.hunter_id == hunter_id).first()
    if not hunter:
        raise HTTPException(status_code=404, detail="Hunter not found")

    manager_id = get_manager_id(current_user)
    if manager_id and hunter.manager_id != manager_id:
        raise HTTPException(status_code=403, detail="Hunter is not in your scope")

    old_status = hunter.availability_status
    hunter.availability_status = body.availability_status
    hunter.updated_at = datetime.utcnow()

    _log_activity(
        db, "HUNTER", hunter_id, "AVAILABILITY_UPDATED", current_user,
        old_value=old_status, new_value=body.availability_status,
        note=f"Availability changed from {old_status} to {body.availability_status}",
    )

    db.commit()
    return {"message": f"Hunter availability updated to {body.availability_status}"}
