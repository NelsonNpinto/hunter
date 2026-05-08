from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ...core.activity_logger import _dec, _dt
from ...core.database import get_db
from ... import models
from .auth import get_current_user

router = APIRouter()


@router.get("")
def list_customers(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]
    
    customers = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "CUSTOMER",
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).all()
    ter_map = {t.territory_id: t.name for t in db.query(models.Territory).all()}
    hun_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    return [
        {
            "party_id": c.party_id,
            "party_name": c.party_name,
            "customer_type": c.customer_type,
            "city": c.city,
            "contact_person": c.contact_person,
            "phone": c.phone,
            "credit_limit": _dec(c.credit_limit),
            "status": c.status,
            "territory": ter_map.get(c.territory_id),
            "hunter_name": hun_map.get(c.assigned_hunter_id),
        }
        for c in customers
    ]


@router.get("/{party_id}")
def get_customer(party_id: str, db: Session = Depends(get_db)):
    c = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == party_id,
        models.PartyMaster.party_type == "CUSTOMER",
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")

    territory = (
        db.query(models.Territory).filter(models.Territory.territory_id == c.territory_id).first()
        if c.territory_id
        else None
    )
    hunter = (
        db.query(models.Hunter).filter(models.Hunter.hunter_id == c.assigned_hunter_id).first()
        if c.assigned_hunter_id
        else None
    )
    orders = (
        db.query(models.SalesOrder)
        .filter(models.SalesOrder.party_id == party_id)
        .order_by(models.SalesOrder.updated_at.desc())
        .all()
    )
    assignments = (
        db.query(models.PartyAssignment)
        .filter(models.PartyAssignment.party_id == party_id)
        .order_by(models.PartyAssignment.assigned_from.desc())
        .all()
    )
    hun_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    linked_lead = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        or_(
            models.PartyMaster.converted_to_customer_id == party_id,
            models.PartyMaster.converted_customer_id == party_id,
        ),
    ).first()
    activities = (
        db.query(models.ActivityLog)
        .filter(
            models.ActivityLog.entity_type == "PARTY",
            models.ActivityLog.entity_id == party_id,
        )
        .order_by(models.ActivityLog.timestamp.desc())
        .limit(50)
        .all()
    )

    approved_total = sum(float(o.total_amount or 0) for o in orders if o.approved_at)
    credit_limit = float(c.credit_limit or 0)
    credit_used = approved_total
    credit_pct = round(credit_used / credit_limit * 100, 1) if credit_limit > 0 else 0.0

    def _derived(o):
        return "APPROVED" if o.approved_at else ("REJECTED" if (o.rejected_at or o.rejection_reason) else "PENDING_APPROVAL")

    return {
        "party_id": c.party_id,
        "party_name": c.party_name,
        "party_code": c.party_code,
        "customer_type": c.customer_type,
        "source": c.source,
        "stage": c.stage,
        "city": c.city,
        "area": c.area,
        "state": c.state,
        "address": c.address,
        "contact_person": c.contact_person,
        "phone": c.phone,
        "email": c.email,
        "gst_number": c.gst_number,
        "credit_limit": _dec(c.credit_limit),
        "status": c.status,
        "created_at": _dt(c.created_at),
        "updated_at": _dt(c.updated_at),
        "first_activity_at": _dt(c.first_activity_at),
        "last_activity_at": _dt(c.last_activity_at),
        "converted_at": _dt(c.converted_at),
        "created_by": c.created_by,
        "territory": {
            "territory_id": territory.territory_id,
            "name": territory.name,
            "city": territory.city,
            "region": territory.region,
        } if territory else None,
        "hunter": {
            "hunter_id": hunter.hunter_id,
            "name": hunter.name,
            "phone": hunter.phone,
            "email": hunter.email,
        } if hunter else None,
        "stats": {
            "total_orders": len(orders),
            "approved_orders": sum(1 for o in orders if o.approved_at),
            "total_order_value": round(approved_total, 2),
            "credit_limit": credit_limit,
            "credit_used": round(credit_used, 2),
            "credit_pct": credit_pct,
        },
        "orders": [
            {
                "so_id": o.so_id,
                "total_amount": _dec(o.total_amount),
                "status": o.status,
                "derived_status": _derived(o),
                "order_date": _dt(o.order_date),
                "order_type": o.order_type,
                "approved_at": _dt(o.approved_at),
                "rejected_at": _dt(o.rejected_at),
                "rejection_reason": o.rejection_reason,
            }
            for o in orders
        ],
        "assignments": [
            {
                "assignment_id": a.assignment_id,
                "hunter_name": hun_map.get(a.hunter_id, "-"),
                "hunter_id": a.hunter_id,
                "role_type": a.role_type,
                "is_current": a.is_current,
                "assigned_from": _dt(a.assigned_from),
                "assigned_to": _dt(a.assigned_to),
                "reason": a.reason,
            }
            for a in assignments
        ],
        "linked_lead": {
            "party_id": linked_lead.party_id,
            "party_name": linked_lead.party_name,
            "source": linked_lead.source,
            "stage": linked_lead.stage,
            "interest_category": linked_lead.interest_category,
            "converted_at": _dt(linked_lead.converted_at),
            "created_at": _dt(linked_lead.created_at),
            "last_activity_at": _dt(linked_lead.last_activity_at),
        } if linked_lead else None,
        "activity_log": [
            {
                "id": a.id,
                "action": a.action,
                "entity_id": a.entity_id,
                "actor_name": a.actor_name,
                "note": a.note,
                "old_value": a.old_value,
                "new_value": a.new_value,
                "timestamp": _dt(a.timestamp),
            }
            for a in activities
        ],
    }
