from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from ...core.database import get_db
from ... import models

router = APIRouter()

@router.get("/hunter-performance")
def hunter_performance(db: Session = Depends(get_db)):
    hunters = db.query(models.Hunter).all()
    cutoff = datetime.utcnow() - timedelta(days=7)
    result = []
    for h in hunters:
        leads = db.query(models.Lead).filter(models.Lead.assigned_hunter_id == h.hunter_id).all()
        converted = sum(1 for l in leads if l.stage == "CONVERTED")
        total = len(leads)
        stale = sum(1 for l in leads if l.last_activity_at and l.last_activity_at < cutoff and l.stage in ["ASSIGNED", "IN_PROGRESS"])
        orders = db.query(models.SalesOrder).filter(models.SalesOrder.hunter_id == h.hunter_id).all()
        approved = sum(1 for o in orders if o.status == "APPROVED")
        rejected = sum(1 for o in orders if o.status == "REJECTED")
        total_val = sum(float(o.total_amount or 0) for o in orders if o.status == "APPROVED")
        result.append({
            "hunter_id": h.hunter_id, "name": h.name, "area": h.assigned_area,
            "total_leads": total, "converted_leads": converted,
            "conversion_rate": round(converted / total * 100, 1) if total > 0 else 0.0,
            "stale_lead_count": stale, "orders_approved": approved, "orders_rejected": rejected,
            "total_order_value": total_val,
            "rejection_rate": round(rejected / len(orders) * 100, 1) if orders else 0.0,
        })
    return result

@router.get("/territory-performance")
def territory_performance(db: Session = Depends(get_db)):
    territories = db.query(models.Territory).all()
    result = []
    for t in territories:
        leads = db.query(models.Lead).filter(models.Lead.territory_id == t.territory_id).all()
        converted = sum(1 for l in leads if l.stage == "CONVERTED")
        total_val = sum(float(l.estimated_order_value or 0) for l in leads if l.stage == "CONVERTED")
        hunter_count = db.query(models.HunterAssignment).filter(
            models.HunterAssignment.entity_id == t.territory_id,
            models.HunterAssignment.entity_type == "TERRITORY",
            models.HunterAssignment.effective_to == None
        ).count()
        result.append({
            "territory_id": t.territory_id, "territory_name": t.territory_name,
            "city": t.city, "region": t.region,
            "total_leads": len(leads), "conversions": converted,
            "total_order_value": total_val, "hunter_count": hunter_count,
        })
    return result

@router.get("/order-summary")
def order_summary(db: Session = Depends(get_db)):
    orders = db.query(models.SalesOrder).all()
    by_status = {}
    for o in orders:
        by_status[o.status] = by_status.get(o.status, 0) + 1
    approved = [o for o in orders if o.status == "APPROVED"]
    rejected = [o for o in orders if o.status == "REJECTED"]
    pending = [o for o in orders if o.status == "PENDING_APPROVAL"]
    total_approved = sum(float(o.total_amount or 0) for o in approved)
    total_pending = sum(float(o.total_amount or 0) for o in pending)
    times = []
    for o in approved:
        if o.decided_at and o.created_at:
            times.append((o.decided_at - o.created_at).total_seconds() / 3600)
    avg_approval_hrs = round(sum(times) / len(times), 1) if times else 0
    return {
        "orders_by_status": by_status,
        "total_approved_value": total_approved,
        "total_pending_value": total_pending,
        "avg_approval_time_hours": avg_approval_hrs,
        "rejection_rate": round(len(rejected) / len(orders) * 100, 1) if orders else 0,
        "rework_rate": round(by_status.get("REWORK", 0) / len(orders) * 100, 1) if orders else 0,
    }

@router.get("/product-performance")
def product_performance(db: Session = Depends(get_db)):
    lines = db.query(models.SalesOrderLinePricing).all()
    by_cat = {}
    for li in lines:
        pm = db.query(models.ProductMaster).filter(models.ProductMaster.product_id == li.product_id).first()
        cat = pm.category if pm else "UNKNOWN"
        if cat not in by_cat:
            by_cat[cat] = {"category": cat, "order_count": 0, "total_quantity": 0,
                           "total_revenue": 0.0, "margins": []}
        by_cat[cat]["order_count"] += 1
        by_cat[cat]["total_quantity"] += li.quantity
        by_cat[cat]["total_revenue"] += float(li.line_total or 0)
        if li.margin_pct: by_cat[cat]["margins"].append(float(li.margin_pct))
    result = []
    for cat, data in by_cat.items():
        avg_margin = round(sum(data["margins"]) / len(data["margins"]), 1) if data["margins"] else 0
        result.append({
            "category": cat, "order_count": data["order_count"],
            "total_quantity": data["total_quantity"],
            "total_revenue": data["total_revenue"], "avg_margin_pct": avg_margin,
        })
    return sorted(result, key=lambda x: x["total_revenue"], reverse=True)
