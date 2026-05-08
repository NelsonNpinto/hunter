from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from ...core.activity_logger import _dec
from ...core.database import get_db
from ...schemas import DashboardStats
from ... import models
from .auth import get_current_user

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from fastapi import HTTPException
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")

    valid_territory_ids = [t[0] for t in db.query(models.Territory.territory_id).filter(models.Territory.region == manager.region).all()]

    total_leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).count()
    unassigned = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.stage == "NEW",
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).count()
    pending_appr = db.query(models.SalesOrder).filter(
        models.SalesOrder.approved_at.is_(None),
        models.SalesOrder.rejected_at.is_(None),
        models.SalesOrder.manager_id == manager.manager_id
    ).count()
    active_hunters = db.query(models.Hunter).filter(
        models.Hunter.status == True,
        models.Hunter.region == manager.region
    ).count()
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    converted = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.stage == "CONVERTED",
        # models.PartyMaster.converted_at >= month_start,
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).count()
    pending_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0)).filter(
        models.SalesOrder.approved_at.is_(None),
        models.SalesOrder.rejected_at.is_(None),
        models.SalesOrder.manager_id == manager.manager_id
    ).scalar()
    approved_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0)).filter(
        models.SalesOrder.approved_at.isnot(None),
        models.SalesOrder.rejected_at.is_(None),
        models.SalesOrder.manager_id == manager.manager_id
    ).scalar()
    derived_order_status = case(
        (models.SalesOrder.rejected_at.isnot(None), "REJECTED"),
        (models.SalesOrder.approved_at.isnot(None), "APPROVED"),
        else_="PENDING_APPROVAL",
    )
    status_rows = db.query(
        derived_order_status.label("status"),
        func.count(models.SalesOrder.so_id),
    ).filter(
        models.SalesOrder.manager_id == manager.manager_id
    ).group_by(
        derived_order_status
    ).all()

    return {
        "total_leads": total_leads,
        "unassigned_leads": unassigned,
        "pending_approvals": pending_appr,
        "active_hunters": active_hunters,
        "converted_leads_this_month": converted,
        "total_order_value_pending": _dec(pending_val),
        "total_order_value_approved": _dec(approved_val),
        "order_status_breakdown": [{"status": s, "count": c} for s, c in status_rows],
    }
