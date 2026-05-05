from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import Optional
from datetime import datetime, timedelta

from ...core.activity_logger import _dec, _dt, _log, _serialize_party
from ...core.database import get_db
from ...core.city_geocoding import get_city_coords_safe
from ...schemas import CreateLeadReq, AssignLeadReq, ReassignLeadReq, StageChangeReq
from ... import models
from ...models.users import User
from .auth import get_current_user

router = APIRouter()

_LEAD = "LEAD"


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


@router.get("/form-options")
def get_lead_form_options(db: Session = Depends(get_db)):
    """
    Returns dropdown options for the Add Lead form:
    - cities (from territories)
    - interest_categories (distinct from existing leads)
    - sources, customer_types, priorities (hardcoded enums)
    """
    # Get unique cities from territories
    territories = db.query(models.Territory).all()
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
        "interest_categories": interest_categories,
    }


@router.get("/pipeline-summary")
def leads_pipeline_summary(db: Session = Depends(get_db)):
    stages = ["NEW", "QUALIFIED", "NEGOTIATION", "CONVERTED", "LOST"]
    result = []
    for st in stages:
        count = db.query(models.PartyMaster).filter(
            models.PartyMaster.party_type == _LEAD,
            models.PartyMaster.stage == st
        ).count()
        result.append({"stage": st, "count": count})
    return result

@router.get("/pipeline")
def leads_pipeline(db: Session = Depends(get_db)):
    return leads_pipeline_summary(db)

@router.get("/stale")
def stale_leads(db: Session = Depends(get_db)):
    cutoff = datetime.utcnow() - timedelta(days=7)
    leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == _LEAD,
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

@router.get("")
def list_leads(
    stage: Optional[str] = None, hunter_id: Optional[str] = None,
    priority: Optional[str] = None, city: Optional[str] = None,
    territory_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    q = db.query(models.PartyMaster).filter(models.PartyMaster.party_type == _LEAD)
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
    result["activity_log"] = [{"id": a.id, "action": a.action,
                                "actor_name": a.actor_name, "actor_role": a.actor_role,
                                "old_value": a.old_value, "new_value": a.new_value,
                                "field_changed": a.field_changed,
                                "note": a.note, "timestamp": _dt(a.timestamp)} for a in activities]
    result["manager_notes"] = [{"id": n.id, "note_text": n.note_text,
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
    
    old_hunter_id = lead.assigned_hunter_id
    lead.assigned_hunter_id = req.hunter_id
    lead.stage = "QUALIFIED"
    if req.priority: lead.priority = req.priority
    lead.last_activity_at = datetime.utcnow()
    if not lead.first_activity_at:
        lead.first_activity_at = datetime.utcnow()
    if hunter.cur_leads is not None:
        hunter.cur_leads += 1
    
    # Generate assignment_id (ASN-XXXX format)
    latest_assignment = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.assignment_id.like("ASN-%")
    ).order_by(models.PartyAssignment.assignment_id.desc()).first()
    
    next_number = 1
    if latest_assignment and latest_assignment.assignment_id:
        try:
            next_number = int(latest_assignment.assignment_id.split("-")[-1]) + 1
        except ValueError:
            next_number = 1
    
    assignment_id = f"ASN-{next_number:04d}"
    
    # Create party_assignment record
    assignment = models.PartyAssignment(
        assignment_id=assignment_id,
        party_id=party_id,
        hunter_id=req.hunter_id,
        manager_id=current_manager_id,
        territory_id=lead.territory_id,
        role_type="PRIMARY",
        assigned_from=datetime.utcnow().date(),
        assigned_to=None,  # Open-ended assignment
        is_current=True,
        reason=req.notes,
        reassigned_by=None,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(assignment)
    
    _log(db, "PARTY", party_id, "ASSIGNED",
         old_val=old_hunter_id, new_val=hunter.hunter_id,
         field_changed="assigned_hunter_id", note=req.notes)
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
            models.PartyAssignment.is_current == True
        ).all()
        for old_assignment in old_assignments:
            old_assignment.is_current = False
            old_assignment.assigned_to = datetime.utcnow().date()
            old_assignment.updated_at = datetime.utcnow()
    
    # Generate new assignment_id
    latest_assignment = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.assignment_id.like("ASN-%")
    ).order_by(models.PartyAssignment.assignment_id.desc()).first()
    
    next_number = 1
    if latest_assignment and latest_assignment.assignment_id:
        try:
            next_number = int(latest_assignment.assignment_id.split("-")[-1]) + 1
        except ValueError:
            next_number = 1
    
    assignment_id = f"ASN-{next_number:04d}"
    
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
        is_current=True,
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
    lead.last_activity_at = datetime.utcnow()
    if new_h.cur_leads is not None:
        new_h.cur_leads += 1
    db.commit()
    return {"message": "Reassigned", "lead": _serialize_party(lead, new_h.name)}

@router.put("/{party_id}/stage")
def change_lead_stage(party_id: str, req: StageChangeReq, db: Session = Depends(get_db)):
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
        if not lead.first_activity_at:
            lead.first_activity_at = datetime.utcnow()
    if req.new_stage == "LOST":
        lead.lost_reason = req.lost_reason
    if req.new_stage == "NEGOTIATION" and not lead.first_activity_at:
        lead.first_activity_at = datetime.utcnow()
    db.add(models.PartyStageHistory(
        party_id=party_id, from_stage=old_stage, to_stage=req.new_stage,
        changed_by="MGR-001", changed_by_role="SALES_MANAGER"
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
    
    # Find territory by city
    territory = db.query(models.Territory).filter(
        func.lower(models.Territory.city) == req.city.lower()
    ).first()
    
    if not territory:
        raise HTTPException(400, f"No territory found for city: {req.city}")
    
    party_id = _generate_next_party_id(db)
    
    # Auto-geocode lat/lng from city if not provided
    if req.lat is None or req.lng is None:
        lat, lng = get_city_coords_safe(req.city)
    else:
        lat, lng = req.lat, req.lng
    
    # Create lead
    lead = models.PartyMaster(
        party_id=party_id,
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
        assigned_hunter_id=None,
        assigned_manager_id=current_manager_id,
        created_by=current_user_id,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    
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
