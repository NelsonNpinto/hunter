from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import Optional
from datetime import datetime, timedelta, date
from pydantic import BaseModel
import re

from ...core.activity_logger import _dec, _dt, _serialize_party
from ...core.database import get_db
from ... import models
from ...models.users import User
from .auth import get_current_user

router = APIRouter()

_DEFAULT_PWD_HASH = "$2b$12$nv8eZmrUGc9Gp.a./qpHBuAEB3JG2ck7/pU6l625qL4OvKj1aDx06"


class CreateHunterRequest(BaseModel):
    name: str
    region: str
    specialization: str
    capacity: int
    phone: Optional[str] = None
    email: Optional[str] = None
    join_date: Optional[date] = None
    primary_city: str


class UpdateHunterRequest(BaseModel):
    name: Optional[str] = None
    region: Optional[str] = None
    specialization: Optional[str] = None
    capacity: Optional[int] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    join_date: Optional[date] = None
    primary_city: Optional[str] = None
    availability_status: Optional[str] = None
    status: Optional[bool] = None


def _serialize_hunter_summary(h, active_leads: int = 0, orders_count: int = 0, total_order_val=0, converted: int = 0, total_leads: int = 0):
    cap = h.capacity or 10
    conv_rate = round(converted / total_leads * 100, 1) if total_leads > 0 else 0.0
    return {
        "hunter_id": h.hunter_id, "name": h.name,
        "region": h.region, "primary_city": h.primary_city,
        "assigned_area": h.primary_city,
        "specialization": h.specialization,
        "availability_status": h.availability_status,
        "status": "ACTIVE" if h.status else "INACTIVE",
        "capacity": cap, "cur_leads": active_leads, "current_load": active_leads,
        "phone": h.phone, "email": h.email,
        "join_date": _dt(h.join_date),
        "orders_count": orders_count,
        "total_order_value": _dec(total_order_val),
        "conversion_rate": conv_rate, "converted_leads": converted,
    }


@router.get("")
def list_hunters(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    hunters = db.query(models.Hunter).filter(models.Hunter.region == manager.region).all()
    res = []
    for h in hunters:
        active = db.query(models.PartyMaster).filter(
            models.PartyMaster.party_type == "LEAD",
            models.PartyMaster.assigned_hunter_id == h.hunter_id,
            models.PartyMaster.stage.in_(["NEW", "QUALIFIED", "NEGOTIATION"])
        ).count()
        orders_count = db.query(models.SalesOrder)\
            .filter(models.SalesOrder.hunter_id == h.hunter_id).count()
        total_order_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0))\
            .filter(models.SalesOrder.hunter_id == h.hunter_id,
                    models.SalesOrder.approved_at != None).scalar()
        converted = db.query(models.PartyMaster).filter(
            models.PartyMaster.party_type == "LEAD",
            models.PartyMaster.assigned_hunter_id == h.hunter_id,
            models.PartyMaster.stage == "CONVERTED"
        ).count()
        total_leads = db.query(models.PartyMaster).filter(
            models.PartyMaster.party_type == "LEAD",
            models.PartyMaster.assigned_hunter_id == h.hunter_id
        ).count()
        conv_rate = round(converted / total_leads * 100, 1) if total_leads > 0 else 0.0
        res.append(_serialize_hunter_summary(h, active, orders_count, total_order_val, converted, total_leads))
    return res


@router.post("")
def create_hunter(
    payload: CreateHunterRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # ── Auto-generate hunter_id in HNT-XXX format ──────────────
    existing_ids = [h.hunter_id for h in db.query(models.Hunter).all()]
    nums = []
    for hid in existing_ids:
        m = re.match(r"HNT-(\d+)", hid)
        if m:
            nums.append(int(m.group(1)))
    next_num = max(nums, default=0) + 1
    hunter_id = f"HNT-{next_num:03d}"

    # ── manager_id comes from the logged-in user ────────────────
    manager_id = current_user.linked_entity_id

    now = datetime.utcnow()

    hunter = models.Hunter(
        hunter_id=hunter_id,
        name=payload.name,
        manager_id=manager_id,
        region=payload.region,
        specialization=payload.specialization,
        capacity=payload.capacity,
        cur_leads=0,
        load_pct=0.0,
        phone=payload.phone,
        email=payload.email,
        join_date=payload.join_date,
        status=True,
        primary_city=payload.primary_city,
        availability_status="AVAILABLE",
        created_at=now,
        updated_at=now,
    )
    db.add(hunter)
    db.flush()  # persist hunter so FK is valid before user insert

    # ── Auto-generate user_id in USR-XXX format ────────────────
    existing_user_ids = [u.user_id for u in db.query(User).all()]
    user_nums = []
    for uid in existing_user_ids:
        um = re.match(r"USR-0*(\d+)", uid)
        if um:
            user_nums.append(int(um.group(1)))
    next_user_num = max(user_nums, default=0) + 1
    new_user_id = f"USR-{next_user_num:03d}"

    # ── Derive username: firstname.initial_of_lastname ──────────
    name_parts = payload.name.strip().split()
    first = name_parts[0].lower() if name_parts else "hunter"
    initial = name_parts[-1][0].lower() if len(name_parts) > 1 else ""
    base_username = f"{first}.{initial}" if initial else first
    username = base_username
    suffix = 1
    while db.query(User).filter(User.username == username).first():
        username = f"{base_username}{suffix}"
        suffix += 1

    system_email = f"{username}@stackhunt.com"

    user = User(
        user_id=new_user_id,
        username=username,
        full_name=payload.name,
        email=system_email,
        phone=payload.phone,
        password_hash=_DEFAULT_PWD_HASH,
        user_role="HUNTER",
        linked_entity_id=hunter_id,
        status=True,
        created_at=now,
        updated_at=now,
    )
    db.add(user)

    db.commit()
    db.refresh(hunter)

    return {
        "hunter_id": hunter.hunter_id,
        "name": hunter.name,
        "region": hunter.region,
        "primary_city": hunter.primary_city,
        "availability_status": hunter.availability_status,
        "status": "ACTIVE",
        "capacity": hunter.capacity,
        "cur_leads": 0,
        "current_load": 0,
        "phone": hunter.phone,
        "email": hunter.email,
        "orders_count": 0,
        "total_order_value": 0,
        "conversion_rate": 0,
        "converted_leads": 0,
    }


@router.put("/{hunter_id}")
def update_hunter(
    hunter_id: str,
    payload: UpdateHunterRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")

    hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == hunter_id).first()
    if not hunter:
        raise HTTPException(404, "Hunter not found")

    if hunter.manager_id and hunter.manager_id != manager.manager_id:
        raise HTTPException(403, "Hunter is not assigned to this manager")
    if not hunter.manager_id and hunter.region != manager.region:
        raise HTTPException(403, "Hunter is outside this manager's region")

    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(hunter, field, value)

    hunter.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(hunter)

    active = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.assigned_hunter_id == hunter.hunter_id,
        models.PartyMaster.stage.in_(["NEW", "QUALIFIED", "NEGOTIATION"])
    ).count()
    orders_count = db.query(models.SalesOrder).filter(models.SalesOrder.hunter_id == hunter.hunter_id).count()
    total_order_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0)).filter(
        models.SalesOrder.hunter_id == hunter.hunter_id,
        models.SalesOrder.approved_at != None,
    ).scalar()
    converted = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.assigned_hunter_id == hunter.hunter_id,
        models.PartyMaster.stage == "CONVERTED"
    ).count()
    total_leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.assigned_hunter_id == hunter.hunter_id
    ).count()

    return _serialize_hunter_summary(hunter, active, orders_count, total_order_val, converted, total_leads)


@router.get("/{hunter_id}")

def get_hunter(hunter_id: str, db: Session = Depends(get_db)):
    h = db.query(models.Hunter).filter(models.Hunter.hunter_id == hunter_id).first()
    if not h: raise HTTPException(404, "Hunter not found")
    leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.assigned_hunter_id == hunter_id
    ).all()
    ter_map = {t.territory_id: t.name for t in db.query(models.Territory).all()}
    orders  = db.query(models.SalesOrder)\
        .filter(models.SalesOrder.hunter_id == hunter_id)\
        .order_by(models.SalesOrder.updated_at.desc()).all()
    assignments = db.query(models.PartyAssignment)\
        .filter(models.PartyAssignment.hunter_id == hunter_id).all()
    activities = db.query(models.ActivityLog)\
        .filter(or_(models.ActivityLog.entity_id == hunter_id,
                    models.ActivityLog.actor_id == hunter_id))\
        .order_by(models.ActivityLog.timestamp.desc()).limit(30).all()
    notes = db.query(models.ManagerNote)\
        .filter(models.ManagerNote.entity_type == "HUNTER",
                models.ManagerNote.entity_id == hunter_id)\
        .order_by(models.ManagerNote.created_at.desc()).all()
    cutoff    = datetime.utcnow() - timedelta(days=7)
    converted = sum(1 for l in leads if l.stage == "CONVERTED")
    total     = len(leads)
    active_count = sum(1 for l in leads if l.stage in ["NEW", "QUALIFIED", "NEGOTIATION"])
    stale     = sum(1 for l in leads if l.last_activity_at and l.last_activity_at < cutoff
                    and l.stage in ["NEW", "QUALIFIED", "NEGOTIATION"])
    total_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0))\
        .filter(models.SalesOrder.hunter_id == hunter_id,
                models.SalesOrder.approved_at != None).scalar()
    party_map = {p.party_id: p.party_name for p in db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "CUSTOMER").all()}
    territory = db.query(models.Territory).filter(
        models.Territory.region == h.region
    ).first()
    recent_visits = db.query(models.ActivityLog).filter(
        models.ActivityLog.actor_id == hunter_id,
        models.ActivityLog.entity_type == "PARTY"
    ).order_by(models.ActivityLog.timestamp.desc()).limit(10).all()
    capacity = h.capacity or 10
    return {
        "hunter_id": h.hunter_id, "name": h.name, "manager_id": h.manager_id,
        "region": h.region, "specialization": h.specialization,
        "primary_city": h.primary_city, "availability_status": h.availability_status,
        "status": h.status, "capacity": capacity, "cur_leads": active_count,
        "current_load": active_count,
        "phone": h.phone, "email": h.email, "join_date": _dt(h.join_date),
        "territory": {
            "territory_id": territory.territory_id, "name": territory.name,
            "city": territory.city, "region": territory.region,
        } if territory else None,
        "stats": {
            "total_leads": total, "converted_leads": converted,
            "conversion_rate": round(converted / total * 100, 1) if total > 0 else 0.0,
            "stale_lead_count": stale, "total_order_value": _dec(total_val),
        },
        "leads": [_serialize_party(l, h.name, ter_map.get(l.territory_id)) for l in leads],
        "orders": [{"so_id": o.so_id, "customer_id": o.customer_id,
                    "party_name": party_map.get(o.customer_id),
                    "order_type": o.order_type, "total_amount": _dec(o.total_amount),
                    "status": o.status,
                    "derived_status": "APPROVED" if o.approved_at else ("REJECTED" if (o.rejected_at or o.rejection_reason) else "PENDING_APPROVAL"),
                    "order_date": _dt(o.order_date)} for o in orders],
        "assignments": [{"assignment_id": a.assignment_id, "party_id": a.party_id,
                         "role_type": a.role_type, "is_current": a.is_current,
                         "assigned_from": _dt(a.assigned_from),
                         "assigned_to": _dt(a.assigned_to),
                         "reason": a.reason} for a in assignments],
        "activity_log": [{"log_id": a.log_id, "id": a.log_id, "activity_id": a.log_id,
                          "action": a.action,
                          "entity_type": a.entity_type, "entity_id": a.entity_id,
                          "actor_name": a.actor_name, "note": a.note,
                          "old_value": a.old_value, "new_value": a.new_value,
                          "timestamp": _dt(a.timestamp)} for a in activities],
        "recent_visits": [{"log_id": a.log_id, "id": a.log_id, "activity_id": a.log_id,
                           "action": a.action,
                           "entity_id": a.entity_id,
                           "party_name": party_map.get(a.entity_id, a.entity_id),
                           "note": a.note, "new_value": a.new_value,
                           "timestamp": _dt(a.timestamp)} for a in recent_visits],
        "manager_notes": [{"note_id": n.note_id, "id": n.note_id,
                           "note_text": n.note_text,
                           "note_type": n.note_type, "is_private": n.is_private,
                           "created_by_name": n.created_by_name,
                           "created_at": _dt(n.created_at)} for n in notes],
    }


@router.get("/{hunter_id}/leads")
def hunter_leads(hunter_id: str, db: Session = Depends(get_db)):
    leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.assigned_hunter_id == hunter_id
    ).all()
    return [{"party_id": l.party_id, "party_name": l.party_name,
             "stage": l.stage, "priority": l.priority,
             "last_activity_at": _dt(l.last_activity_at)} for l in leads]
