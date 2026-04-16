"""
Analytics endpoints — aggregated performance metrics.

Routes (prefix /api/v1/manager/analytics):
  GET  /hunter-performance    — per-hunter KPI table
  GET  /territory-performance — per-territory KPI table
  GET  /order-trends          — monthly order volume/value trend (kept for backwards compat)
  GET  /order-summary         — aggregate order stats + monthly trend (prompt spec)
  GET  /product-performance   — per-category revenue + top/bottom 10 products
  GET  /visit-summary         — visit counts by hunter/territory/outcome
  GET  /lead-funnel           — pipeline funnel breakdown
  GET  /conversion-rate       — overall + monthly conversion stats
"""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.customer import CustomerMaster
from app.stakc_loic_manager.models.sales_order import SalesOrder, SalesOrderLine, SalesOrderLinePricing
from app.stakc_loic_manager.models.visit import VisitLog
from app.stakc_loic_manager.models.product import ProductMaster
from app.stakc_loic_manager.schemas.analytics_schemas import (
    HunterPerformanceRow,
    TerritoryPerformanceRow,
    OrderTrendPoint,
    LeadFunnelStage,
    ConversionRateStats,
    OrderSummaryResponse,
    ProductCategoryPerf,
    ProductTopItem,
    ProductPerformanceResponse,
    VisitByDimension,
    VisitSummaryResponse,
)

router = APIRouter()

ACTIVE_STAGES = ["ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION"]


def _hunter_metrics(db: Session, hunter_id: str) -> dict:
    stale_cutoff = datetime.utcnow() - timedelta(days=7)
    total = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.assigned_hunter_id == hunter_id).scalar() or 0
    active = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage.in_(ACTIVE_STAGES)).scalar() or 0
    converted = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage == "CONVERTED").scalar() or 0
    lost = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage == "LOST").scalar() or 0
    stale = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.assigned_hunter_id == hunter_id, PartyMaster.stage.in_(ACTIVE_STAGES), PartyMaster.last_activity_at < stale_cutoff).scalar() or 0
    submitted = db.query(func.count(SalesOrder.so_id)).filter(SalesOrder.hunter_id == hunter_id).scalar() or 0
    approved = db.query(func.count(SalesOrder.so_id)).filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "APPROVED").scalar() or 0
    rejected = db.query(func.count(SalesOrder.so_id)).filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "REJECTED").scalar() or 0
    total_value = db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0)).filter(SalesOrder.hunter_id == hunter_id, SalesOrder.status == "APPROVED").scalar() or 0.0
    visits = db.query(func.count(VisitLog.visit_id)).filter(VisitLog.hunter_id == hunter_id).scalar() or 0
    return dict(
        total_leads=total, active_leads=active, converted=converted, lost=lost,
        stale_lead_count=stale,
        conversion_rate=round(converted / total * 100, 2) if total > 0 else 0.0,
        total_orders_submitted=submitted, total_orders_approved=approved, total_orders_rejected=rejected,
        total_approved_value=float(total_value),
        avg_order_value=round(float(total_value) / approved, 2) if approved > 0 else 0.0,
        total_visits=visits,
    )


# ---------------------------------------------------------------------------
# GET /hunter-performance
# ---------------------------------------------------------------------------

@router.get("/hunter-performance", response_model=list[HunterPerformanceRow])
def hunter_performance(
    sort_by: Optional[str] = Query("total_approved_value"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(Hunter)
    if manager_id:
        q = q.filter(Hunter.manager_id == manager_id)
    hunters = q.all()

    rows = []
    for h in hunters:
        m = _hunter_metrics(db, h.hunter_id)
        rows.append(HunterPerformanceRow(
            hunter_id=h.hunter_id, hunter_name=h.name, region=h.region,
            primary_city=h.primary_city, manager_id=h.manager_id, **m,
        ))

    # Sort
    sort_fields = {
        "total_approved_value": lambda r: r.total_approved_value,
        "conversion_rate":      lambda r: r.conversion_rate,
        "total_leads":          lambda r: r.total_leads,
        "total_orders_approved":lambda r: r.total_orders_approved,
    }
    key_fn = sort_fields.get(sort_by, sort_fields["total_approved_value"])
    rows.sort(key=key_fn, reverse=True)
    return rows


# ---------------------------------------------------------------------------
# GET /territory-performance
# ---------------------------------------------------------------------------

@router.get("/territory-performance", response_model=list[TerritoryPerformanceRow])
def territory_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(Territory)
    if manager_id:
        q = q.filter(Territory.manager_id == manager_id)
    territories = q.all()

    rows = []
    for t in territories:
        tid = t.territory_id
        total = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.territory_id == tid).scalar() or 0
        active = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.territory_id == tid, PartyMaster.stage.in_(ACTIVE_STAGES)).scalar() or 0
        unassigned = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.territory_id == tid, PartyMaster.stage == "UNASSIGNED").scalar() or 0
        converted = db.query(func.count(PartyMaster.party_id)).filter(PartyMaster.territory_id == tid, PartyMaster.stage == "CONVERTED").scalar() or 0
        customers = db.query(func.count(CustomerMaster.customer_id)).filter(CustomerMaster.territory_id == tid).scalar() or 0
        total_orders = db.query(func.count(SalesOrder.so_id)).filter(SalesOrder.territory_id == tid).scalar() or 0
        total_value = db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0)).filter(SalesOrder.territory_id == tid, SalesOrder.status == "APPROVED").scalar() or 0.0

        rows.append(TerritoryPerformanceRow(
            territory_id=tid, territory_name=t.name, region=t.region, city=t.city,
            total_leads=total, active_leads=active, unassigned_leads=unassigned,
            converted=converted,
            conversion_rate=round(converted / total * 100, 2) if total > 0 else 0.0,
            total_customers=customers, total_orders=total_orders,
            total_approved_value=float(total_value),
        ))

    rows.sort(key=lambda r: r.total_approved_value, reverse=True)
    return rows


# ---------------------------------------------------------------------------
# GET /order-trends
# ---------------------------------------------------------------------------

@router.get("/order-trends", response_model=list[OrderTrendPoint])
def order_trends(
    months: int = Query(6, ge=1, le=24),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    cutoff = datetime.utcnow() - timedelta(days=months * 30)

    # Use date_trunc (PostgreSQL); falls back gracefully if DB doesn't support it
    try:
        q = db.query(
            func.to_char(func.date_trunc("month", SalesOrder.submitted_at), "YYYY-MM").label("period"),
            func.count(SalesOrder.so_id).label("submitted"),
            func.coalesce(func.sum(SalesOrder.total_amount), 0.0).label("total_val"),
        ).filter(SalesOrder.submitted_at >= cutoff)

        if manager_id:
            q = q.filter(SalesOrder.manager_id == manager_id)

        rows = q.group_by(text("1")).order_by(text("1")).all()

        result = []
        for r in rows:
            # Count approved/rejected separately
            approved_q = db.query(func.count(SalesOrder.so_id)).filter(
                SalesOrder.submitted_at >= cutoff,
                SalesOrder.status == "APPROVED",
                func.to_char(func.date_trunc("month", SalesOrder.submitted_at), "YYYY-MM") == r.period,
            )
            rejected_q = db.query(func.count(SalesOrder.so_id)).filter(
                SalesOrder.submitted_at >= cutoff,
                SalesOrder.status == "REJECTED",
                func.to_char(func.date_trunc("month", SalesOrder.submitted_at), "YYYY-MM") == r.period,
            )
            if manager_id:
                approved_q = approved_q.filter(SalesOrder.manager_id == manager_id)
                rejected_q = rejected_q.filter(SalesOrder.manager_id == manager_id)

            approved = approved_q.scalar() or 0
            rejected = rejected_q.scalar() or 0
            total_val = float(r.total_val or 0)

            result.append(OrderTrendPoint(
                period=r.period,
                orders_submitted=r.submitted,
                orders_approved=approved,
                orders_rejected=rejected,
                total_value=round(total_val, 2),
                avg_value=round(total_val / r.submitted, 2) if r.submitted > 0 else 0.0,
            ))
        return result
    except Exception:
        return []


# ---------------------------------------------------------------------------
# GET /lead-funnel
# ---------------------------------------------------------------------------

@router.get("/lead-funnel", response_model=list[LeadFunnelStage])
def lead_funnel(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(PartyMaster)
    if manager_id:
        from sqlalchemy import or_
        territory_ids = [t[0] for t in db.query(Territory.territory_id).filter(Territory.manager_id == manager_id).all()]
        q = q.filter(or_(
            PartyMaster.assigned_manager_id == manager_id,
            (PartyMaster.stage == "UNASSIGNED") & (PartyMaster.territory_id.in_(territory_ids) if territory_ids else False),
        ))

    stage_rows = (
        q.with_entities(
            PartyMaster.stage,
            func.count(PartyMaster.party_id).label("cnt"),
            func.coalesce(func.sum(PartyMaster.estimated_order_value), 0.0).label("val"),
        )
        .group_by(PartyMaster.stage)
        .all()
    )

    total_leads = sum(r.cnt for r in stage_rows)
    stage_order = ["UNASSIGNED", "ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION", "CONVERTED", "LOST"]

    rows_dict = {r.stage: r for r in stage_rows}
    result = []
    for stage in stage_order:
        r = rows_dict.get(stage)
        cnt = r.cnt if r else 0
        result.append(LeadFunnelStage(
            stage=stage,
            count=cnt,
            pct_of_total=round(cnt / total_leads * 100, 2) if total_leads > 0 else 0.0,
            total_estimated_value=float(r.val if r else 0),
        ))
    return result


# ---------------------------------------------------------------------------
# GET /conversion-rate
# ---------------------------------------------------------------------------

@router.get("/conversion-rate", response_model=ConversionRateStats)
def conversion_rate(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    stale_cutoff = now - timedelta(days=7)

    q = db.query(PartyMaster)
    if manager_id:
        from sqlalchemy import or_
        territory_ids = [t[0] for t in db.query(Territory.territory_id).filter(Territory.manager_id == manager_id).all()]
        q = q.filter(or_(
            PartyMaster.assigned_manager_id == manager_id,
            (PartyMaster.stage == "UNASSIGNED") & (PartyMaster.territory_id.in_(territory_ids) if territory_ids else False),
        ))

    total = q.count()
    converted = q.filter(PartyMaster.stage == "CONVERTED").count()
    lost = q.filter(PartyMaster.stage == "LOST").count()
    in_pipeline = q.filter(PartyMaster.stage.in_(ACTIVE_STAGES)).count()
    unassigned = q.filter(PartyMaster.stage == "UNASSIGNED").count()
    stale = q.filter(PartyMaster.stage.in_(ACTIVE_STAGES), PartyMaster.last_activity_at < stale_cutoff).count()

    monthly_new = q.filter(PartyMaster.created_at >= first_of_month).count()
    monthly_converted = q.filter(PartyMaster.stage == "CONVERTED", PartyMaster.converted_at >= first_of_month).count()
    monthly_lost = q.filter(PartyMaster.stage == "LOST", PartyMaster.last_activity_at >= first_of_month).count()

    return ConversionRateStats(
        total_leads=total,
        converted=converted,
        lost=lost,
        in_pipeline=in_pipeline,
        unassigned=unassigned,
        overall_conversion_rate=round(converted / total * 100, 2) if total > 0 else 0.0,
        monthly_new_leads=monthly_new,
        monthly_converted=monthly_converted,
        monthly_lost=monthly_lost,
        monthly_conversion_rate=round(monthly_converted / monthly_new * 100, 2) if monthly_new > 0 else 0.0,
        stale_leads=stale,
    )


# ---------------------------------------------------------------------------
# GET /order-summary  (prompt spec: aggregates + monthly trend)
# ---------------------------------------------------------------------------

@router.get("/order-summary", response_model=OrderSummaryResponse)
def order_summary(
    months: int = Query(6, ge=1, le=24),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    cutoff = datetime.utcnow() - timedelta(days=months * 30)

    q = db.query(SalesOrder).filter(SalesOrder.submitted_at >= cutoff)
    if manager_id:
        q = q.filter(SalesOrder.manager_id == manager_id)

    total_submitted = q.count()
    total_approved  = q.filter(SalesOrder.status == "APPROVED").count()
    total_rejected  = q.filter(SalesOrder.status == "REJECTED").count()
    total_rework    = q.filter(SalesOrder.status == "REWORK").count()
    total_pending   = q.filter(SalesOrder.status == "PENDING_APPROVAL").count()

    approved_value = float(
        db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
        .filter(SalesOrder.submitted_at >= cutoff, SalesOrder.status == "APPROVED",
                *([SalesOrder.manager_id == manager_id] if manager_id else []))
        .scalar() or 0.0
    )
    pending_value = float(
        db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
        .filter(SalesOrder.submitted_at >= cutoff, SalesOrder.status == "PENDING_APPROVAL",
                *([SalesOrder.manager_id == manager_id] if manager_id else []))
        .scalar() or 0.0
    )

    # Avg approval time in hours (approved orders only)
    try:
        approved_orders = (
            db.query(SalesOrder.submitted_at, SalesOrder.approved_at)
            .filter(
                SalesOrder.submitted_at >= cutoff,
                SalesOrder.status == "APPROVED",
                SalesOrder.approved_at.isnot(None),
                SalesOrder.submitted_at.isnot(None),
                *([SalesOrder.manager_id == manager_id] if manager_id else []),
            )
            .all()
        )
        if approved_orders:
            diffs = [
                (r.approved_at - r.submitted_at).total_seconds() / 3600
                for r in approved_orders
                if r.approved_at and r.submitted_at
            ]
            avg_approval_hours = round(sum(diffs) / len(diffs), 2) if diffs else 0.0
        else:
            avg_approval_hours = 0.0
    except Exception:
        avg_approval_hours = 0.0

    # Monthly trend (re-use order_trends logic)
    monthly_trend = []
    try:
        mq = db.query(
            func.to_char(func.date_trunc("month", SalesOrder.submitted_at), "YYYY-MM").label("period"),
            func.count(SalesOrder.so_id).label("submitted"),
            func.coalesce(func.sum(SalesOrder.total_amount), 0.0).label("total_val"),
        ).filter(SalesOrder.submitted_at >= cutoff)
        if manager_id:
            mq = mq.filter(SalesOrder.manager_id == manager_id)
        for r in mq.group_by(text("1")).order_by(text("1")).all():
            total_val = float(r.total_val or 0)
            monthly_trend.append(OrderTrendPoint(
                period=r.period,
                orders_submitted=r.submitted,
                total_value=round(total_val, 2),
                avg_value=round(total_val / r.submitted, 2) if r.submitted > 0 else 0.0,
            ))
    except Exception:
        pass

    return OrderSummaryResponse(
        total_submitted=total_submitted,
        total_approved=total_approved,
        total_rejected=total_rejected,
        total_rework=total_rework,
        total_pending=total_pending,
        total_approved_value=round(approved_value, 2),
        total_pending_value=round(pending_value, 2),
        approval_rate=round(total_approved / total_submitted * 100, 2) if total_submitted > 0 else 0.0,
        rejection_rate=round(total_rejected / total_submitted * 100, 2) if total_submitted > 0 else 0.0,
        rework_rate=round(total_rework / total_submitted * 100, 2) if total_submitted > 0 else 0.0,
        avg_approval_time_hours=avg_approval_hours,
        monthly_trend=monthly_trend,
    )


# ---------------------------------------------------------------------------
# GET /product-performance
# ---------------------------------------------------------------------------

@router.get("/product-performance", response_model=ProductPerformanceResponse)
def product_performance(
    months: int = Query(6, ge=1, le=24),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    cutoff = datetime.utcnow() - timedelta(days=months * 30)

    # Approved order IDs in scope
    so_q = db.query(SalesOrder.so_id).filter(
        SalesOrder.submitted_at >= cutoff,
        SalesOrder.status == "APPROVED",
    )
    if manager_id:
        so_q = so_q.filter(SalesOrder.manager_id == manager_id)
    approved_so_ids = [r[0] for r in so_q.all()]

    if not approved_so_ids:
        return ProductPerformanceResponse()

    # Per-product aggregates from order lines + pricing
    line_rows = (
        db.query(
            SalesOrderLine.product_id,
            func.count(SalesOrderLine.sol_id).label("order_count"),
            func.coalesce(func.sum(SalesOrderLine.quantity), 0).label("total_qty"),
        )
        .filter(SalesOrderLine.so_id.in_(approved_so_ids))
        .group_by(SalesOrderLine.product_id)
        .all()
    )

    pricing_rows = (
        db.query(
            SalesOrderLine.product_id,
            func.coalesce(func.sum(SalesOrderLinePricing.line_total), 0.0).label("total_rev"),
            func.coalesce(func.avg(SalesOrderLinePricing.margin_pct), 0.0).label("avg_margin"),
        )
        .join(SalesOrderLinePricing, SalesOrderLine.sol_id == SalesOrderLinePricing.sol_id)
        .filter(SalesOrderLine.so_id.in_(approved_so_ids))
        .group_by(SalesOrderLine.product_id)
        .all()
    )

    pricing_map = {r.product_id: r for r in pricing_rows}

    # Product lookup
    product_ids = [r.product_id for r in line_rows if r.product_id]
    products = {p.product_id: p for p in db.query(ProductMaster).filter(ProductMaster.product_id.in_(product_ids)).all()}

    product_stats = []
    category_map: dict = {}
    for r in line_rows:
        if not r.product_id:
            continue
        p = products.get(r.product_id)
        cat = p.category if p else "Unknown"
        pr = pricing_map.get(r.product_id)
        rev = float(pr.total_rev) if pr else 0.0
        margin = float(pr.avg_margin) if pr else 0.0
        qty = int(r.total_qty or 0)

        product_stats.append(ProductTopItem(
            product_id=r.product_id,
            product_name=p.product_name if p else None,
            category=cat,
            qty_ordered=qty,
            total_revenue=round(rev, 2),
        ))

        if cat not in category_map:
            category_map[cat] = {"order_count": 0, "total_qty": 0, "total_rev": 0.0, "margins": []}
        category_map[cat]["order_count"] += int(r.order_count or 0)
        category_map[cat]["total_qty"]   += qty
        category_map[cat]["total_rev"]   += rev
        if margin:
            category_map[cat]["margins"].append(margin)

    by_category = [
        ProductCategoryPerf(
            category=cat,
            order_count=v["order_count"],
            total_quantity=v["total_qty"],
            total_revenue=round(v["total_rev"], 2),
            avg_margin_pct=round(sum(v["margins"]) / len(v["margins"]), 2) if v["margins"] else 0.0,
        )
        for cat, v in sorted(category_map.items(), key=lambda x: x[1]["total_rev"], reverse=True)
    ]

    sorted_by_qty = sorted(product_stats, key=lambda x: x.qty_ordered, reverse=True)

    return ProductPerformanceResponse(
        by_category=by_category,
        top_10_by_quantity=sorted_by_qty[:10],
        bottom_10_by_quantity=sorted_by_qty[-10:] if len(sorted_by_qty) > 10 else [],
    )


# ---------------------------------------------------------------------------
# GET /visit-summary
# ---------------------------------------------------------------------------

@router.get("/visit-summary", response_model=VisitSummaryResponse)
def visit_summary(
    months: int = Query(3, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    cutoff = datetime.utcnow() - timedelta(days=months * 30)

    q = db.query(VisitLog).filter(VisitLog.visit_date >= cutoff.date())
    if manager_id:
        hunter_ids = [h[0] for h in db.query(Hunter.hunter_id).filter(Hunter.manager_id == manager_id).all()]
        q = q.filter(VisitLog.hunter_id.in_(hunter_ids))

    total = q.count()
    days_in_period = (datetime.utcnow() - cutoff).days or 1

    # By outcome
    outcome_rows = (
        q.with_entities(VisitLog.outcome, func.count(VisitLog.visit_id).label("cnt"))
        .group_by(VisitLog.outcome).all()
    )
    by_outcome = [
        VisitByDimension(
            dimension=r.outcome or "UNKNOWN",
            count=r.cnt,
            pct_of_total=round(r.cnt / total * 100, 2) if total > 0 else 0.0,
        )
        for r in sorted(outcome_rows, key=lambda x: x.cnt, reverse=True)
    ]

    # By hunter
    hunter_rows = (
        q.with_entities(VisitLog.hunter_id, func.count(VisitLog.visit_id).label("cnt"))
        .group_by(VisitLog.hunter_id).all()
    )
    hunter_name_map = {
        h.hunter_id: h.name
        for h in db.query(Hunter).filter(Hunter.hunter_id.in_([r.hunter_id for r in hunter_rows if r.hunter_id])).all()
    }
    by_hunter = [
        VisitByDimension(
            dimension=hunter_name_map.get(r.hunter_id, r.hunter_id or "UNKNOWN"),
            dimension_id=r.hunter_id,
            count=r.cnt,
            pct_of_total=round(r.cnt / total * 100, 2) if total > 0 else 0.0,
        )
        for r in sorted(hunter_rows, key=lambda x: x.cnt, reverse=True)
    ]

    # By territory
    territory_rows = (
        q.with_entities(VisitLog.territory_id, func.count(VisitLog.visit_id).label("cnt"))
        .group_by(VisitLog.territory_id).all()
    )
    territory_name_map = {
        t.territory_id: t.name
        for t in db.query(Territory).filter(Territory.territory_id.in_([r.territory_id for r in territory_rows if r.territory_id])).all()
    }
    by_territory = [
        VisitByDimension(
            dimension=territory_name_map.get(r.territory_id, r.territory_id or "UNKNOWN"),
            dimension_id=r.territory_id,
            count=r.cnt,
            pct_of_total=round(r.cnt / total * 100, 2) if total > 0 else 0.0,
        )
        for r in sorted(territory_rows, key=lambda x: x.cnt, reverse=True)
    ]

    return VisitSummaryResponse(
        total_visits=total,
        avg_visits_per_day=round(total / days_in_period, 2),
        visits_by_outcome=by_outcome,
        visits_by_hunter=by_hunter,
        visits_by_territory=by_territory,
    )
