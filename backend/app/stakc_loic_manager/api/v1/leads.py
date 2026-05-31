import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta

from ...core.activity_logger import _dec, _dt, _log, _serialize_party
from ...core.database import get_db
from ...core.city_geocoding import get_city_coords_safe
from ...core.notification_service import NotificationService
from ...schemas import CreateLeadReq, AssignLeadReq, ReassignLeadReq, StageChangeReq
from ... import models
from ...models.users import User
from .auth import get_current_user

router = APIRouter()

_LEAD = "LEAD"

# ─────────────────────────────────────────────────────────────────────────────
# Specialization keyword map for fuzzy matching against lead interest_category
# ─────────────────────────────────────────────────────────────────────────────
_SPEC_KEYWORDS: Dict[str, List[str]] = {
    "Gold Jewellery":       ["gold", "plain gold", "22k", "18k"],
    "Diamond Jewellery":    ["diamond", "solitaire", "studded"],
    "Rings & Earrings":     ["ring", "earring", "stud", "hoop"],
    "Necklaces & Chains":   ["necklace", "chain", "pendant", "mangalsutra"],
    "Bangles & Bracelets":  ["bangle", "bracelet", "kada"],
    "Platinum Jewellery":   ["platinum"],
    "Mixed / All Categories": [],   # matches anything — lower weight
}

def _spec_matches(specialization: str, interest_category: str) -> bool:
    """Return True if hunter specialization keyword-matches the lead's interest category."""
    if not specialization or not interest_category:
        return False
    if specialization == "Mixed / All Categories":
        return True
    keywords = _SPEC_KEYWORDS.get(specialization, [])
    cat_lower = interest_category.lower()
    spec_lower = specialization.lower()
    # direct partial match
    if spec_lower in cat_lower or cat_lower in spec_lower:
        return True
    return any(kw in cat_lower for kw in keywords)


def _score_hunters(
    lead: models.PartyMaster,
    territory: models.Territory,
    hunters: List[models.Hunter],
    db: Session,
) -> List[Dict[str, Any]]:
    """
    Score every eligible hunter for this lead and return ranked list.

    Scoring weights (max 130):
      +40  territory primary hunter
      +20  territory secondary hunter
      +25  city match
      +15  region match
      +20  specialization match
      +15  low workload (linear 0-15, fully available = 15)
      +15  past assignments in this territory (capped)
      +10  recent visits in this territory (last 90 days)
      +10  availability AVAILABLE bonus
      +5   availability ON_FIELD bonus
      -50  ON_LEAVE / BUSY penalty (soft disqualifier)
    """
    ninety_days_ago = datetime.utcnow() - timedelta(days=90)

    # Fetch territory-level assignment counts per hunter (all time)
    ter_assign_counts: Dict[str, int] = {}
    if territory:
        rows = (
            db.query(models.PartyAssignment.hunter_id, func.count())
            .filter(models.PartyAssignment.territory_id == territory.territory_id)
            .group_by(models.PartyAssignment.hunter_id)
            .all()
        )
        ter_assign_counts = {r[0]: r[1] for r in rows}

    # Fetch recent visit counts per hunter in this territory
    visit_counts: Dict[str, int] = {}
    if territory:
        rows = (
            db.query(models.VisitLog.hunter_id, func.count())
            .filter(
                models.VisitLog.territory_id == territory.territory_id,
                models.VisitLog.visit_date >= ninety_days_ago.date(),
            )
            .group_by(models.VisitLog.hunter_id)
            .all()
        )
        visit_counts = {r[0]: r[1] for r in rows}

    results = []
    for h in hunters:
        score = 0
        reasons = []

        # ── Rule 1: Territory assignment ──────────────────────────
        if territory:
            if territory.primary_hunter == h.hunter_id:
                score += 40
                reasons.append("territory_primary")
            elif territory.secondary_hunter == h.hunter_id:
                score += 20
                reasons.append("territory_secondary")

        # ── Rule 2: City match ─────────────────────────────────────
        if h.primary_city and lead.city and h.primary_city.lower() == lead.city.lower():
            score += 25
            reasons.append("city_match")

        # ── Rule 3: Region match ───────────────────────────────────
        ter_region = territory.region if territory else None
        if ter_region and h.region and h.region.upper() == ter_region.upper():
            score += 15
            reasons.append("region_match")

        # ── Rule 4: Specialization match ───────────────────────────
        if _spec_matches(h.specialization or "", lead.interest_category or ""):
            bonus = 10 if h.specialization == "Mixed / All Categories" else 20
            score += bonus
            reasons.append("specialization_match")

        # ── Rule 5: Workload (inverse) ─────────────────────────────
        capacity = h.capacity or 10
        cur = h.cur_leads or 0
        load_ratio = cur / capacity if capacity > 0 else 1.0
        workload_pts = max(0, round(15 * (1 - load_ratio)))
        score += workload_pts
        if load_ratio < 0.5:
            reasons.append("low_workload")

        # ── Rule 6: Past territory assignments ─────────────────────
        past_count = ter_assign_counts.get(h.hunter_id, 0)
        territory_exp_pts = min(15, past_count * 5)
        score += territory_exp_pts
        if past_count > 0:
            reasons.append("territory_experience")

        # ── Rule 7: Recent visits ──────────────────────────────────
        if visit_counts.get(h.hunter_id, 0) > 0:
            score += 10
            reasons.append("recent_visits")

        # ── Rule 8: Availability status bonus/penalty ──────────────
        avail = (h.availability_status or "").upper()
        if avail == "AVAILABLE":
            score += 10
            reasons.append("available")
        elif avail == "ON_FIELD":
            score += 5
        elif avail in ("ON_LEAVE", "INACTIVE"):
            score -= 50

        results.append({
            "hunter_id": h.hunter_id,
            "name": h.name,
            "primary_city": h.primary_city,
            "region": h.region,
            "specialization": h.specialization,
            "cur_leads": cur,
            "capacity": capacity,
            "load_pct": round(load_ratio * 100),
            "availability_status": h.availability_status,
            "score": score,
            "match_reasons": reasons,
            "is_recommended": score >= 50,
        })

    results.sort(key=lambda x: x["score"], reverse=True)
    return results


def _generate_next_party_id(db: Session) -> str:
    latest_id = db.query(models.PartyMaster.party_id).filter(
        models.PartyMaster.party_id.like("PRT-%")
    ).order_by(models.PartyMaster.party_id.desc()).first()

    next_number = 1
    if latest_id and latest_id[0]:
        try:
            next_number = int(latest_id[0].split("-")[-1]) + 1
        except ValueError:
            next_number = 1

    return f"PRT-{next_number:04d}"

def _generate_next_party_code(db: Session) -> str:
    latest_code = db.query(models.PartyMaster.party_code).filter(
        models.PartyMaster.party_code.like("LEAD-%")
    ).order_by(models.PartyMaster.party_code.desc()).first()

    next_number = 1
    if latest_code and latest_code[0]:
        try:
            next_number = int(latest_code[0].split("-")[-1]) + 1
        except ValueError:
            next_number = 1

    return f"LEAD-{next_number:04d}"


def _generate_next_assignment_id(db: Session) -> str:
    latest_assignment = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.assignment_id.like("ASN-%")
    ).order_by(models.PartyAssignment.assignment_id.desc()).first()

    next_number = 1
    if latest_assignment and latest_assignment.assignment_id:
        try:
            next_number = int(latest_assignment.assignment_id.split("-")[-1]) + 1
        except ValueError:
            next_number = 1

    return f"ASN-{next_number:04d}"


def _lead_assignment_reason(lead: models.PartyMaster) -> str:
    source = (lead.source or "REFERRAL").replace("_", " ").replace("-", " ").strip().lower()
    return f"Auto-assigned by GIS proximity – {source or 'referral'}"


@router.get("/form-options")
def get_lead_form_options(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """
    Returns dropdown options for the Add Lead form:
    - cities (from territories)
    - interest_categories (distinct from existing leads)
    - sources, customer_types, priorities (hardcoded enums)
    """
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")

    # Get unique cities from territories in the logged-in manager's region.
    territories = db.query(models.Territory).filter(models.Territory.region == manager.region).all()
    cities = sorted(list(set(t.city for t in territories if t.city)))
    
    # Get unique interest categories from existing leads
    interest_categories = db.query(models.PartyMaster.interest_category)\
        .filter(models.PartyMaster.party_type == _LEAD,
                models.PartyMaster.interest_category.isnot(None),
                models.PartyMaster.interest_category != '')\
        .distinct().all()
    interest_categories = sorted([ic[0] for ic in interest_categories])
    
    return {
        "sources": ["WALK_IN", "REFERRAL", "EXHIBITION", "STATIC_IMPORT", "ONLINE_INQUIRY", "TRADE_FAIR", "COLD_CALL", "SOCIAL_MEDIA"],
        "customer_types": ["RETAILER", "DISTRIBUTOR", "WHOLESALE"],
        "priorities": ["HIGH", "MEDIUM", "LOW"],
        "cities": cities,
        "manager_region": manager.region,
        "interest_categories": interest_categories,
    }


@router.get("/pipeline-summary")
def leads_pipeline_summary(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]
    
    stages = ["NEW", "QUALIFIED", "NEGOTIATION", "CONVERTED", "LOST"]
    result = []
    for st in stages:
        count = db.query(models.PartyMaster).filter(
            models.PartyMaster.party_type == _LEAD,
            models.PartyMaster.stage == st,
            models.PartyMaster.territory_id.in_(valid_territory_ids)
        ).count()
        result.append({"stage": st, "count": count})
    return result

@router.get("/pipeline")
def leads_pipeline(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return leads_pipeline_summary(db, current_user)

@router.get("/stale")
def stale_leads(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]
    
    cutoff = datetime.utcnow() - timedelta(days=7)
    leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == _LEAD,
        models.PartyMaster.territory_id.in_(valid_territory_ids),
        models.PartyMaster.stage.in_(["NEW", "QUALIFIED", "NEGOTIATION"]),
        or_(models.PartyMaster.last_activity_at < cutoff,
            models.PartyMaster.last_activity_at == None)
    ).all()
    hunter_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    result = []
    for lead in leads:
        last = lead.last_activity_at
        days_stale = (datetime.utcnow() - last).days if last else 999
        result.append({
            **_serialize_party(lead, hunter_map.get(lead.assigned_hunter_id)),
            "days_stale": days_stale
        })
    return sorted(result, key=lambda x: x["days_stale"], reverse=True)


@router.get("/followups")
def get_followups(
    days_ahead: int = Query(30, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]

    from datetime import date as _date
    today = _date.today()
    cutoff = today + timedelta(days=days_ahead)

    visits = (
        db.query(models.VisitLog)
        .filter(
            models.VisitLog.next_followup_date.isnot(None),
            models.VisitLog.next_followup_date <= cutoff,
        )
        .order_by(models.VisitLog.next_followup_date.asc())
        .all()
    )

    party_ids = {v.party_id for v in visits if v.party_id}
    parties = {
        p.party_id: p for p in db.query(models.PartyMaster).filter(
            models.PartyMaster.party_id.in_(party_ids),
            models.PartyMaster.territory_id.in_(valid_territory_ids),
            models.PartyMaster.party_type == _LEAD,
        ).all()
    }
    hunter_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    territory_map = {
        t.territory_id: t.name
        for t in db.query(models.Territory)
        .filter(models.Territory.territory_id.in_(valid_territory_ids))
        .all()
    }

    result = []
    for v in visits:
        if v.party_id not in parties:
            continue
        party = parties[v.party_id]
        fd = v.next_followup_date
        overdue = fd < today if fd else False
        result.append({
            "visit_id": v.visit_id,
            "followup_date": fd.isoformat() if fd else None,
            "overdue": overdue,
            "days_until": (fd - today).days if fd else None,
            "party_id": v.party_id,
            "party_name": party.party_name,
            "stage": party.stage,
            "priority": party.priority,
            "city": party.city,
            "hunter_id": v.hunter_id,
            "hunter_name": hunter_map.get(v.hunter_id),
            "territory_id": v.territory_id,
            "territory_name": territory_map.get(v.territory_id),
            "visit_outcome": v.outcome,
            "visit_type": v.visit_type,
            "remarks": v.remarks,
        })
    return result


@router.get("/{lead_id}/stage-history")
def lead_stage_history(
    lead_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(models.PartyStageHistory)
        .filter(models.PartyStageHistory.party_id == lead_id)
        .order_by(models.PartyStageHistory.transitioned_at.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "from_stage": r.from_stage,
            "to_stage": r.to_stage,
            "changed_by": r.changed_by,
            "changed_by_role": r.changed_by_role,
            "transitioned_at": r.transitioned_at.isoformat() if r.transitioned_at else None,
        }
        for r in rows
    ]


@router.get("/{party_id}/recommended-hunters")
def get_recommended_hunters(
    party_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return active hunters scored and ranked for assignment to this lead.
    Hunters with score >= 50 are flagged as is_recommended=True.
    """
    lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == _LEAD,
    ).first()
    if not lead:
        raise HTTPException(404, "Lead not found")

    territory = db.query(models.Territory).filter(
        models.Territory.territory_id == lead.territory_id
    ).first() if lead.territory_id else None

    manager_id = current_user.linked_entity_id
    eligible_hunters = db.query(models.Hunter).filter(
        models.Hunter.manager_id == manager_id,
        models.Hunter.status == True,
        models.Hunter.availability_status.notin_(["ON_LEAVE", "INACTIVE"]),
    ).all()

    ranked = _score_hunters(lead, territory, eligible_hunters, db)
    return {"lead_id": party_id, "recommendations": ranked}


@router.get("")
def list_leads(
    stage: Optional[str] = None, hunter_id: Optional[str] = None,
    priority: Optional[str] = None, city: Optional[str] = None,
    territory_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]
    
    q = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == _LEAD,
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    )
    if stage:
        if stage.upper() == 'ACTIVE':
            q = q.filter(func.upper(models.PartyMaster.stage).in_(['NEW','QUALIFIED','NEGOTIATION']))
        else:
            q = q.filter(func.upper(models.PartyMaster.stage) == stage.upper())
    if hunter_id:    q = q.filter(models.PartyMaster.assigned_hunter_id == hunter_id)
    if priority:     q = q.filter(func.upper(models.PartyMaster.priority) == priority.upper())
    if city:         q = q.filter(models.PartyMaster.city.ilike(f"%{city}%"))
    if territory_id: q = q.filter(models.PartyMaster.territory_id == territory_id)
    total = q.count()
    leads = q.order_by(models.PartyMaster.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    hunter_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    ter_map = {t.territory_id: t.name for t in db.query(models.Territory).all()}
    items = [_serialize_party(l, hunter_map.get(l.assigned_hunter_id), ter_map.get(l.territory_id)) for l in leads]
    return {"total": total, "page": page, "limit": limit, "items": items}

@router.get("/{party_id}")
def get_lead(party_id: str, db: Session = Depends(get_db)):
    lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == _LEAD
    ).first()
    if not lead: raise HTTPException(404, "Lead not found")
    hunter = db.query(models.Hunter).filter(
        models.Hunter.hunter_id == lead.assigned_hunter_id
    ).first() if lead.assigned_hunter_id else None
    territory = db.query(models.Territory).filter(
        models.Territory.territory_id == lead.territory_id
    ).first() if lead.territory_id else None
    activities = db.query(models.ActivityLog)\
        .filter(models.ActivityLog.entity_type == "PARTY",
                models.ActivityLog.entity_id == party_id)\
        .order_by(models.ActivityLog.timestamp.desc()).all()
    notes = db.query(models.ManagerNote)\
        .filter(models.ManagerNote.entity_type == "PARTY",
                models.ManagerNote.entity_id == party_id)\
        .order_by(models.ManagerNote.created_at.desc()).all()
    result = _serialize_party(lead, hunter.name if hunter else None,
                               territory.name if territory else None)
    result["hunter_detail"] = {
        "hunter_id": hunter.hunter_id, "name": hunter.name,
        "primary_city": hunter.primary_city, "phone": hunter.phone
    } if hunter else None
    result["territory_detail"] = {
        "territory_id": territory.territory_id, "name": territory.name,
        "city": territory.city, "region": territory.region
    } if territory else None
    result["activity_log"] = [{"log_id": a.log_id, "id": a.log_id, "activity_id": a.log_id,
                                "action": a.action,
                                "actor_name": a.actor_name, "actor_role": a.actor_role,
                                "old_value": a.old_value, "new_value": a.new_value,
                                "field_changed": a.field_changed,
                                "note": a.note, "timestamp": _dt(a.timestamp)} for a in activities]
    result["manager_notes"] = [{"note_id": n.note_id, "id": n.note_id,
                                 "note_text": n.note_text,
                                 "note_type": n.note_type, "is_private": n.is_private,
                                 "created_by_name": n.created_by_name,
                                 "created_at": _dt(n.created_at)} for n in notes]
    return result

@router.put("/{party_id}/assign")
def assign_lead(party_id: str, req: AssignLeadReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == _LEAD
    ).first()
    hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == req.hunter_id).first()
    if not lead or not hunter: raise HTTPException(404, "Not found")
    
    # Get logged-in manager ID
    current_manager_id = current_user.linked_entity_id
    if not current_manager_id:
        raise HTTPException(400, "Logged-in user is not linked to a manager")
    
    now = datetime.utcnow()
    old_hunter_id = lead.assigned_hunter_id
    old_stage = lead.stage

    if old_hunter_id and old_hunter_id != req.hunter_id:
        old_hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == old_hunter_id).first()
        if old_hunter and old_hunter.cur_leads and old_hunter.cur_leads > 0:
            old_hunter.cur_leads -= 1

    old_assignments = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.party_id == party_id,
        models.PartyAssignment.is_current == 'YES'
    ).all()
    for old_assignment in old_assignments:
        old_assignment.is_current = 'NO'
        old_assignment.assigned_to = now.date()
        old_assignment.updated_at = now

    lead.assigned_hunter_id = req.hunter_id
    lead.assigned_manager_id = current_manager_id
    lead.stage = "QUALIFIED"
    if req.priority: lead.priority = req.priority
    lead.last_activity_at = now
    lead.updated_at = now
    if not lead.first_activity_at:
        lead.first_activity_at = now
    if old_hunter_id != req.hunter_id and hunter.cur_leads is not None:
        hunter.cur_leads += 1

    assignment_id = _generate_next_assignment_id(db)
    assignment_reason = _lead_assignment_reason(lead)
    
    # Create party_assignment record
    assignment = models.PartyAssignment(
        assignment_id=assignment_id,
        party_id=party_id,
        hunter_id=req.hunter_id,
        manager_id=current_manager_id,
        territory_id=lead.territory_id,
        role_type="PRIMARY",
        assigned_from=now.date(),
        assigned_to=None,  # Open-ended assignment
        is_current='YES',
        reason=assignment_reason,
        reassigned_by=None,
        created_at=now,
        updated_at=now
    )
    db.add(assignment)

    if old_stage != lead.stage:
        db.add(models.PartyStageHistory(
            party_id=party_id,
            from_stage=old_stage,
            to_stage=lead.stage,
            changed_by=current_user.user_id,
            changed_by_role="SALES_MANAGER",
            transitioned_at=now,
        ))
    
    _log(db, "PARTY", party_id, "ASSIGNED",
         old_val=old_hunter_id, new_val=hunter.hunter_id,
         field_changed="assigned_hunter_id", note=req.notes or assignment_reason)
    
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_manager_id).first()
    manager_name = manager.manager_name if manager else "Manager"

    NotificationService.notify_lead_assigned(
        db=db,
        hunter_id=hunter.hunter_id,
        lead_name=lead.party_name,
        lead_id=party_id,
        assigned_by=manager_name,
        sender_id=current_manager_id,
        send_email=True
    )
    
    db.commit()
    return {"message": "Assigned", "lead": _serialize_party(lead, hunter.name)}

@router.put("/{party_id}/reassign")
def reassign_lead(party_id: str, req: ReassignLeadReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == _LEAD
    ).first()
    new_h = db.query(models.Hunter).filter(models.Hunter.hunter_id == req.new_hunter_id).first()
    if not lead or not new_h: raise HTTPException(404, "Not found")
    
    # Get logged-in manager ID
    current_manager_id = current_user.linked_entity_id
    if not current_manager_id:
        raise HTTPException(400, "Logged-in user is not linked to a manager")
    
    old_h_name = None
    if lead.assigned_hunter_id:
        old_h = db.query(models.Hunter).filter(
            models.Hunter.hunter_id == lead.assigned_hunter_id
        ).first()
        if old_h:
            old_h_name = old_h.name
            if old_h.cur_leads and old_h.cur_leads > 0:
                old_h.cur_leads -= 1
        
        # Mark old assignment as not current
        old_assignments = db.query(models.PartyAssignment).filter(
            models.PartyAssignment.party_id == party_id,
            models.PartyAssignment.is_current == 'YES'
        ).all()
        for old_assignment in old_assignments:
            old_assignment.is_current = 'NO'
            old_assignment.assigned_to = datetime.utcnow().date()
            old_assignment.updated_at = datetime.utcnow()
    
    assignment_id = _generate_next_assignment_id(db)
    
    # Create new party_assignment record
    assignment = models.PartyAssignment(
        assignment_id=assignment_id,
        party_id=party_id,
        hunter_id=req.new_hunter_id,
        manager_id=current_manager_id,
        territory_id=lead.territory_id,
        role_type="PRIMARY",
        assigned_from=datetime.utcnow().date(),
        assigned_to=None,
        is_current='YES',
        reason=req.reason,
        reassigned_by=current_user.user_id,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(assignment)
    
    _log(db, "PARTY", party_id, "REASSIGNED",
         old_val=old_h_name, new_val=new_h.name,
         field_changed="assigned_hunter_id", note=req.reason)
    lead.assigned_hunter_id = req.new_hunter_id
    lead.assigned_manager_id = current_manager_id
    lead.last_activity_at = datetime.utcnow()
    lead.updated_at = datetime.utcnow()
    if new_h.cur_leads is not None:
        new_h.cur_leads += 1
    
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_manager_id).first()
    manager_name = manager.manager_name if manager else "Manager"

    NotificationService.notify_lead_reassigned(
        db=db,
        hunter_id=new_h.hunter_id,
        lead_name=lead.party_name,
        lead_id=party_id,
        reassigned_by=manager_name,
        reason=req.reason,
        sender_id=current_manager_id,
        send_email=True
    )
    
    db.commit()
    return {"message": "Reassigned", "lead": _serialize_party(lead, new_h.name)}

@router.put("/{party_id}/stage")
def change_lead_stage(party_id: str, req: StageChangeReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == _LEAD
    ).first()
    if not lead: raise HTTPException(404, "Lead not found")
    if req.new_stage == "LOST" and not req.lost_reason:
        raise HTTPException(400, "lost_reason is required when marking a lead as LOST")
    old_stage = lead.stage
    lead.stage = req.new_stage
    lead.last_activity_at = datetime.utcnow()
    if req.new_stage == "CONVERTED":
        lead.converted_at = datetime.utcnow()
        lead.status = "COMPLETED"
        if not lead.first_activity_at:
            lead.first_activity_at = datetime.utcnow()
    if req.new_stage == "LOST":
        lead.lost_reason = req.lost_reason
        lead.status = "INACTIVE"
    if req.new_stage == "NEGOTIATION" and not lead.first_activity_at:
        lead.first_activity_at = datetime.utcnow()
    db.add(models.PartyStageHistory(
        party_id=party_id, from_stage=old_stage, to_stage=req.new_stage,
        changed_by=current_user.user_id, changed_by_role="SALES_MANAGER",
        transitioned_at=datetime.utcnow()
    ))
    _log(db, "PARTY", party_id, "STAGE_CHANGED",
         old_val=old_stage, new_val=req.new_stage,
         field_changed="stage", note=req.note)
    db.commit()
    return {"message": f"Stage changed to {req.new_stage}"}


@router.post("", status_code=201)
def create_lead(req: CreateLeadReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Create a new lead. Manager must be authenticated.
    - Assigns territory based on city
    - Sets assigned_manager_id from current user's linked_entity_id
    - Sets created_by from current user's user_id
    - Sets party_type=LEAD, stage=NEW, assigned_hunter_id=null, credit_limit=0
    """
    current_user_id = current_user.user_id
    current_manager_id = current_user.linked_entity_id

    if not current_manager_id:
        raise HTTPException(400, "Logged-in user is not linked to a manager")

    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_manager_id).first()
    if not manager:
        raise HTTPException(400, "Logged-in user's manager profile was not found")
    
    # Find territory by city — auto-create if not found
    territory = db.query(models.Territory).filter(
        func.lower(models.Territory.city) == req.city.strip().lower(),
        models.Territory.region == manager.region,
    ).first()

    if not territory:
        # Auto-generate TER-XXX id
        existing_ter_ids = [t.territory_id for t in db.query(models.Territory).all()]
        ter_nums = []
        for tid in existing_ter_ids:
            tm = re.match(r"TER-0*(\d+)", tid)
            if tm:
                ter_nums.append(int(tm.group(1)))
        next_ter_num = max(ter_nums, default=0) + 1
        new_ter_id = f"TER-{next_ter_num:03d}"
        city_title = req.city.strip().title()
        territory = models.Territory(
            territory_id=new_ter_id,
            name=f"{city_title} Territory",
            city=city_title,
            region=manager.region,
            manager_id=current_manager_id,
            primary_hunter=None,
            secondary_hunter=None,
            total_stores=0,
            status="ACTIVE",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )
        db.add(territory)
        db.flush()
    
    party_id = _generate_next_party_id(db)
    party_code = _generate_next_party_code(db)
    
    # Auto-geocode lat/lng from city if not provided
    if req.lat is None or req.lng is None:
        lat, lng = get_city_coords_safe(req.city)
    else:
        lat, lng = req.lat, req.lng
    
    # Create lead
    lead = models.PartyMaster(
        party_id=party_id,
        party_code=party_code,
        party_name=req.party_name,
        party_type="LEAD",
        source=req.source,
        customer_type=req.customer_type,
        city=req.city,
        territory_id=territory.territory_id,
        stage="NEW",
        priority=req.priority,
        interest_category=req.interest_category,
        contact_person=req.contact_person,
        phone=req.phone,
        email=req.email,
        address=req.address,
        area=req.area,
        state=req.state,
        gst_number=req.gst_number,
        lat=lat,
        lng=lng,
        credit_limit=0,
        status="ACTIVE",
        assigned_hunter_id=None,
        assigned_manager_id=current_manager_id,
        created_by=current_user_id,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    
    # Increment total_stores on territory
    territory.total_stores = (territory.total_stores or 0) + 1
    territory.updated_at = datetime.utcnow()

    db.add(lead)
    _log(db, "PARTY", party_id, "CREATED",
         note=f"Lead created by manager: {req.party_name} in {req.city}")
    db.commit()
    db.refresh(lead)
    
    return {
        "message": "Lead created successfully",
        "party_id": party_id,
        "lead": _serialize_party(lead, None, territory.name)
    }
