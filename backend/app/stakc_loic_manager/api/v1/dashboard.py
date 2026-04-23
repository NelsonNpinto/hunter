from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ...core.activity_logger import _dec
from ...core.database import get_db
from ...schemas import DashboardStats
from ... import models

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    total_leads = db.query(models.PartyMaster).filter(models.PartyMaster.party_type == "LEAD").count()
    unassigned = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.stage == "UNASSIGNED",
    ).count()
    pending_appr = db.query(models.SalesOrder).filter(models.SalesOrder.status == "PENDING_APPROVAL").count()
    active_hunters = db.query(models.Hunter).filter(models.Hunter.status == True).count()
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    converted = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.stage == "CONVERTED",
        models.PartyMaster.converted_at >= month_start,
    ).count()
    pending_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0)).filter(
        models.SalesOrder.status == "PENDING_APPROVAL"
    ).scalar()
    approved_val = db.query(func.coalesce(func.sum(models.SalesOrder.total_amount), 0)).filter(
        models.SalesOrder.status == "APPROVED"
    ).scalar()
    status_rows = db.query(models.SalesOrder.status, func.count(models.SalesOrder.so_id)).group_by(
        models.SalesOrder.status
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
