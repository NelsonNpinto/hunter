"""
Visit log read-only endpoints.

Routes (prefix /api/v1/manager/visits):
  GET  /                  — list visits (filtered, paginated)
  GET  /{visit_id}        — visit detail with hunter + party info
"""

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.visit import VisitLog
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory

router = APIRouter()


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class VisitListItem(BaseModel):
    visit_id: str
    visit_date: Optional[date] = None
    hunter_id: Optional[str] = None
    hunter_name: Optional[str] = None
    party_id: Optional[str] = None
    party_name: Optional[str] = None
    territory_id: Optional[str] = None
    territory_name: Optional[str] = None
    visit_type: Optional[str] = None
    outcome: Optional[str] = None
    checkin_time: Optional[str] = None
    checkout_time: Optional[str] = None
    next_followup_date: Optional[date] = None

    class Config:
        from_attributes = True


class VisitDetailResponse(VisitListItem):
    checkin_lat: Optional[float] = None
    checkin_lng: Optional[float] = None
    remarks: Optional[str] = None


class VisitListResponse(BaseModel):
    items: list[VisitListItem]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# GET /
# ---------------------------------------------------------------------------

@router.get("/", response_model=VisitListResponse)
def list_visits(
    hunter_id: Optional[str] = Query(None),
    party_id: Optional[str] = Query(None),
    territory_id: Optional[str] = Query(None),
    outcome: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)

    q = db.query(VisitLog)

    # Manager scope — only visits by hunters under this manager
    if manager_id:
        hunter_ids = [
            h[0] for h in db.query(Hunter.hunter_id).filter(Hunter.manager_id == manager_id).all()
        ]
        q = q.filter(VisitLog.hunter_id.in_(hunter_ids))

    if hunter_id:
        q = q.filter(VisitLog.hunter_id == hunter_id)
    if party_id:
        q = q.filter(VisitLog.party_id == party_id)
    if territory_id:
        q = q.filter(VisitLog.territory_id == territory_id)
    if outcome:
        q = q.filter(VisitLog.outcome == outcome)
    if date_from:
        q = q.filter(VisitLog.visit_date >= date_from)
    if date_to:
        q = q.filter(VisitLog.visit_date <= date_to)

    total = q.count()
    visits = q.order_by(VisitLog.visit_date.desc()).offset(skip).limit(limit).all()

    # Build name lookups
    hunter_map = {
        h.hunter_id: h.name
        for h in db.query(Hunter).filter(
            Hunter.hunter_id.in_({v.hunter_id for v in visits if v.hunter_id})
        ).all()
    }
    party_map = {
        p.party_id: p.party_name
        for p in db.query(PartyMaster).filter(
            PartyMaster.party_id.in_({v.party_id for v in visits if v.party_id})
        ).all()
    }
    territory_map = {
        t.territory_id: t.name
        for t in db.query(Territory).filter(
            Territory.territory_id.in_({v.territory_id for v in visits if v.territory_id})
        ).all()
    }

    items = [
        VisitListItem(
            visit_id=v.visit_id,
            visit_date=v.visit_date,
            hunter_id=v.hunter_id,
            hunter_name=hunter_map.get(v.hunter_id),
            party_id=v.party_id,
            party_name=party_map.get(v.party_id),
            territory_id=v.territory_id,
            territory_name=territory_map.get(v.territory_id),
            visit_type=v.visit_type,
            outcome=v.outcome,
            checkin_time=v.checkin_time,
            checkout_time=v.checkout_time,
            next_followup_date=v.next_followup_date,
        )
        for v in visits
    ]

    return VisitListResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{visit_id}
# ---------------------------------------------------------------------------

@router.get("/{visit_id}", response_model=VisitDetailResponse)
def get_visit(
    visit_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    v = db.query(VisitLog).filter(VisitLog.visit_id == visit_id).first()
    if not v:
        raise HTTPException(status_code=404, detail=f"Visit {visit_id} not found")

    hunter = db.query(Hunter).filter(Hunter.hunter_id == v.hunter_id).first() if v.hunter_id else None
    party = db.query(PartyMaster).filter(PartyMaster.party_id == v.party_id).first() if v.party_id else None
    territory = db.query(Territory).filter(Territory.territory_id == v.territory_id).first() if v.territory_id else None

    return VisitDetailResponse(
        visit_id=v.visit_id,
        visit_date=v.visit_date,
        hunter_id=v.hunter_id,
        hunter_name=hunter.name if hunter else None,
        party_id=v.party_id,
        party_name=party.party_name if party else None,
        territory_id=v.territory_id,
        territory_name=territory.name if territory else None,
        visit_type=v.visit_type,
        outcome=v.outcome,
        checkin_time=v.checkin_time,
        checkout_time=v.checkout_time,
        next_followup_date=v.next_followup_date,
        checkin_lat=v.checkin_lat,
        checkin_lng=v.checkin_lng,
        remarks=v.remarks,
    )
