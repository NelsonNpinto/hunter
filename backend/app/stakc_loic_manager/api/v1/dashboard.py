"""
GET /api/v1/manager/dashboard/stats

Returns aggregated KPIs, widget data, and snapshots for the manager dashboard.
Scope: MANAGER sees only their leads/orders/hunters; ADMIN sees all.
"""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import func, and_, or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.manager import Manager
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.sales_order import SalesOrder
from app.stakc_loic_manager.schemas.dashboard_schemas import (
    DashboardStatsResponse,
    HunterSnapshotItem,
)
from app.stakc_loic_manager.schemas.party_schemas import PartyListResponse, PipelineStageSummary
from app.stakc_loic_manager.schemas.order_schemas import OrderListResponse

router = APIRouter()

ACTIVE_STAGES = [
    "ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION"
]


def _build_lead_base_query(db: Session, manager_id: Optional[str]):
    """Return a scoped query on party_master for the given manager."""
    q = db.query(PartyMaster)
    if manager_id:
        territory_ids = [
            t[0] for t in
            db.query(Territory.territory_id)
              .filter(Territory.manager_id == manager_id)
              .all()
        ]
        scope_filter = or_(
            PartyMaster.assigned_manager_id == manager_id,
            and_(
                PartyMaster.stage == "UNASSIGNED",
                PartyMaster.territory_id.in_(territory_ids) if territory_ids else False,
            ),
        )
        q = q.filter(scope_filter)
    return q


def _build_order_base_query(db: Session, manager_id: Optional[str]):
    q = db.query(SalesOrder)
    if manager_id:
        q = q.filter(SalesOrder.manager_id == manager_id)
    return q


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    stale_cutoff = now - timedelta(days=7)

    # ------------------------------------------------------------------ leads
    lead_q = _build_lead_base_query(db, manager_id)

    total_leads = lead_q.count()
    unassigned_leads = lead_q.filter(PartyMaster.stage == "UNASSIGNED").count()
    assigned_leads = lead_q.filter(PartyMaster.stage == "ASSIGNED").count()
    converted_leads_month = lead_q.filter(
        PartyMaster.stage == "CONVERTED",
        PartyMaster.converted_at >= first_of_month,
    ).count()
    stale_leads_count = lead_q.filter(
        PartyMaster.last_activity_at < stale_cutoff,
        PartyMaster.stage.in_(ACTIVE_STAGES),
    ).count()

    # --------------------------------------------------------- pipeline summary
    pipeline_rows = (
        lead_q
        .with_entities(
            PartyMaster.stage,
            func.count(PartyMaster.party_id).label("cnt"),
            func.coalesce(func.sum(PartyMaster.estimated_order_value), 0.0).label("total_val"),
        )
        .group_by(PartyMaster.stage)
        .all()
    )
    pipeline_summary = [
        PipelineStageSummary(
            stage=row.stage or "UNKNOWN",
            count=row.cnt,
            total_estimated_value=float(row.total_val or 0),
        )
        for row in pipeline_rows
    ]

    # ------------------------------------------------------------ stale leads (top 5)
    stale_rows = (
        lead_q
        .filter(
            PartyMaster.last_activity_at < stale_cutoff,
            PartyMaster.stage.in_(ACTIVE_STAGES),
        )
        .outerjoin(Hunter, Hunter.hunter_id == PartyMaster.assigned_hunter_id)
        .with_entities(PartyMaster, Hunter.name.label("hunter_name"))
        .order_by(PartyMaster.last_activity_at.asc())
        .limit(5)
        .all()
    )
    stale_leads = [
        PartyListResponse(
            party_id=p.party_id,
            party_name=p.party_name,
            party_type=p.party_type,
            city=p.city,
            area=p.area,
            stage=p.stage,
            priority=p.priority,
            assigned_hunter_id=p.assigned_hunter_id,
            hunter_name=hn,
            source=p.source,
            interest_category=p.interest_category,
            last_activity_at=p.last_activity_at,
            created_at=p.created_at,
        )
        for p, hn in stale_rows
    ]

    # ------------------------------------------------------------------ orders
    order_q = _build_order_base_query(db, manager_id)

    pending_approvals = order_q.filter(SalesOrder.status == "PENDING_APPROVAL").count()
    approved_orders_month = order_q.filter(
        SalesOrder.status == "APPROVED",
        SalesOrder.approved_at >= first_of_month,
    ).count()
    rejected_orders_month = order_q.filter(
        SalesOrder.status == "REJECTED",
        SalesOrder.rejected_at >= first_of_month,
    ).count()

    pending_order_value = (
        order_q
        .filter(SalesOrder.status == "PENDING_APPROVAL")
        .with_entities(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
        .scalar()
    ) or 0.0

    approved_order_value_month = (
        order_q
        .filter(
            SalesOrder.status == "APPROVED",
            SalesOrder.approved_at >= first_of_month,
        )
        .with_entities(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
        .scalar()
    ) or 0.0

    # ------------------------------------------------------ recent pending orders (top 5)
    pending_rows = (
        order_q
        .filter(SalesOrder.status == "PENDING_APPROVAL")
        .outerjoin(PartyMaster, PartyMaster.party_id == SalesOrder.party_id)
        .outerjoin(Hunter, Hunter.hunter_id == SalesOrder.hunter_id)
        .outerjoin(Territory, Territory.territory_id == SalesOrder.territory_id)
        .with_entities(
            SalesOrder,
            PartyMaster.party_name.label("customer_name"),
            Hunter.name.label("hunter_name"),
            Territory.name.label("territory_name"),
        )
        .order_by(SalesOrder.submitted_at.desc())
        .limit(5)
        .all()
    )
    recent_pending_orders = [
        OrderListResponse(
            so_id=o.so_id,
            order_date=o.order_date,
            customer_name=cname,
            hunter_name=hname,
            order_type=o.order_type,
            status=o.status,
            total_amount=o.total_amount,
            submitted_at=o.submitted_at,
            territory_name=tname,
        )
        for o, cname, hname, tname in pending_rows
    ]

    # ---------------------------------------------------------------- hunters
    hunter_q = db.query(Hunter)
    if manager_id:
        hunter_q = hunter_q.filter(Hunter.manager_id == manager_id)

    total_hunters = hunter_q.count()
    active_hunters = hunter_q.filter(Hunter.status == True).count()

    # Hunter snapshot
    hunters = hunter_q.order_by(Hunter.name).all()
    hunter_snapshot = []
    for h in hunters:
        orders_this_month = (
            db.query(func.count(SalesOrder.so_id))
            .filter(
                SalesOrder.hunter_id == h.hunter_id,
                SalesOrder.submitted_at >= first_of_month,
            )
            .scalar()
        ) or 0
        hunter_snapshot.append(
            HunterSnapshotItem(
                hunter_id=h.hunter_id,
                name=h.name,
                region=h.region,
                primary_city=h.primary_city,
                current_lead_count=h.current_lead_count,
                capacity=h.capacity,
                load_pct=h.load_pct,
                availability_status=h.availability_status,
                orders_this_month=orders_this_month,
            )
        )

    return DashboardStatsResponse(
        total_leads=total_leads,
        unassigned_leads=unassigned_leads,
        assigned_leads=assigned_leads,
        converted_leads_month=converted_leads_month,
        stale_leads_count=stale_leads_count,
        total_hunters=total_hunters,
        active_hunters=active_hunters,
        pending_approvals=pending_approvals,
        approved_orders_month=approved_orders_month,
        rejected_orders_month=rejected_orders_month,
        pending_order_value=float(pending_order_value),
        approved_order_value_month=float(approved_order_value_month),
        pipeline_summary=pipeline_summary,
        recent_pending_orders=recent_pending_orders,
        hunter_snapshot=hunter_snapshot,
        stale_leads=stale_leads,
    )
