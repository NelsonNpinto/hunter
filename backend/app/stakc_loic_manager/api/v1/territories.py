"""
Territory management endpoints.

Routes (prefix /api/v1/manager/territories):
  GET  /                              — list territories
  GET  /{territory_id}                — territory detail + stats
  GET  /{territory_id}/customers      — customers in territory
  GET  /{territory_id}/leads          — active leads in territory
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.customer import CustomerMaster
from app.stakc_loic_manager.models.sales_order import SalesOrder
from app.stakc_loic_manager.schemas.territory_schemas import (
    TerritoryListResponse,
    TerritoryDetailResponse,
    PaginatedTerritoryResponse,
    TerritoryStatsSummary,
    TerritoryHunterItem,
    TerritoryCustomerItem,
    TerritoryLeadItem,
)
from app.stakc_loic_manager.schemas.customer_schemas import (
    CustomerListResponse,
    PaginatedCustomerResponse,
)
from app.stakc_loic_manager.schemas.party_schemas import (
    PartyListResponse,
    PaginatedPartyResponse,
)

router = APIRouter()

ACTIVE_STAGES = [
    "ASSIGNED", "CONTACTED", "MEETING_SCHEDULED", "PROPOSAL_SENT", "NEGOTIATION"
]


def _build_territory_list_item(t: Territory, primary_name, secondary_name) -> TerritoryListResponse:
    return TerritoryListResponse(
        territory_id=t.territory_id,
        name=t.name,
        city=t.city,
        region=t.region,
        manager_id=t.manager_id,
        primary_hunter=t.primary_hunter,
        primary_hunter_name=primary_name,
        secondary_hunter=t.secondary_hunter,
        secondary_hunter_name=secondary_name,
        total_stores=t.total_stores,
        customer_count=t.customer_count,
        active_lead_count=t.active_lead_count,
        status=t.status,
    )


# ---------------------------------------------------------------------------
# GET /  — list territories
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedTerritoryResponse)
def list_territories(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(Territory)
    if manager_id:
        q = q.filter(Territory.manager_id == manager_id)

    total = q.count()
    territories = q.order_by(Territory.name).offset(skip).limit(limit).all()

    items = []
    for t in territories:
        ph = db.query(Hunter).filter(Hunter.hunter_id == t.primary_hunter).first() if t.primary_hunter else None
        sh = db.query(Hunter).filter(Hunter.hunter_id == t.secondary_hunter).first() if t.secondary_hunter else None
        items.append(_build_territory_list_item(t, ph.name if ph else None, sh.name if sh else None))

    return PaginatedTerritoryResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{territory_id}  — territory detail
# ---------------------------------------------------------------------------

@router.get("/{territory_id}", response_model=TerritoryDetailResponse)
def get_territory_detail(
    territory_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    t = db.query(Territory).filter(Territory.territory_id == territory_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Territory not found")

    manager_id = get_manager_id(current_user)
    if manager_id and t.manager_id != manager_id:
        raise HTTPException(status_code=403, detail="Territory is not in your scope")

    # Primary / secondary hunter info
    ph = db.query(Hunter).filter(Hunter.hunter_id == t.primary_hunter).first() if t.primary_hunter else None
    sh = db.query(Hunter).filter(Hunter.hunter_id == t.secondary_hunter).first() if t.secondary_hunter else None

    # Hunters list
    hunters = []
    if ph:
        hunters.append(TerritoryHunterItem(
            hunter_id=ph.hunter_id,
            name=ph.name,
            role="primary",
            availability_status=ph.availability_status,
            current_lead_count=ph.current_lead_count,
        ))
    if sh:
        hunters.append(TerritoryHunterItem(
            hunter_id=sh.hunter_id,
            name=sh.name,
            role="secondary",
            availability_status=sh.availability_status,
            current_lead_count=sh.current_lead_count,
        ))

    # Stats
    total_leads = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.territory_id == territory_id)
          .scalar()
    ) or 0
    active_leads_count = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.territory_id == territory_id, PartyMaster.stage.in_(ACTIVE_STAGES))
          .scalar()
    ) or 0
    converted_count = (
        db.query(func.count(PartyMaster.party_id))
          .filter(PartyMaster.territory_id == territory_id, PartyMaster.stage == "CONVERTED")
          .scalar()
    ) or 0
    total_order_value = (
        db.query(func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
          .filter(SalesOrder.territory_id == territory_id, SalesOrder.status == "APPROVED")
          .scalar()
    ) or 0.0
    customer_count = (
        db.query(func.count(CustomerMaster.customer_id))
          .filter(CustomerMaster.territory_id == territory_id)
          .scalar()
    ) or 0

    stats = TerritoryStatsSummary(
        total_leads=total_leads,
        active_leads=active_leads_count,
        converted=converted_count,
        conversion_rate=round(converted_count / total_leads * 100, 2) if total_leads > 0 else 0.0,
        total_order_value=float(total_order_value),
        customer_count=customer_count,
    )

    # Sample customers (top 10)
    cust_rows = (
        db.query(CustomerMaster)
          .filter(CustomerMaster.territory_id == territory_id)
          .limit(10)
          .all()
    )
    customers = [
        TerritoryCustomerItem(
            customer_id=c.customer_id,
            customer_name=c.customer_name,
            customer_type=c.customer_type,
            city=c.city,
            status=c.status,
            outstanding_balance=c.outstanding_balance,
        )
        for c in cust_rows
    ]

    # Active leads (top 20)
    lead_rows = (
        db.query(PartyMaster, Hunter.name.label("hunter_name"))
          .outerjoin(Hunter, Hunter.hunter_id == PartyMaster.assigned_hunter_id)
          .filter(PartyMaster.territory_id == territory_id, PartyMaster.stage.in_(ACTIVE_STAGES))
          .limit(20)
          .all()
    )
    active_leads = [
        TerritoryLeadItem(
            party_id=p.party_id,
            party_name=p.party_name,
            stage=p.stage,
            priority=p.priority,
            assigned_hunter_id=p.assigned_hunter_id,
            hunter_name=hn,
        )
        for p, hn in lead_rows
    ]

    return TerritoryDetailResponse(
        territory_id=t.territory_id,
        name=t.name,
        city=t.city,
        region=t.region,
        manager_id=t.manager_id,
        primary_hunter=t.primary_hunter,
        primary_hunter_name=ph.name if ph else None,
        secondary_hunter=t.secondary_hunter,
        secondary_hunter_name=sh.name if sh else None,
        total_stores=t.total_stores,
        customer_count=customer_count,
        active_lead_count=active_leads_count,
        status=t.status,
        stats=stats,
        hunters=hunters,
        customers=customers,
        active_leads=active_leads,
    )


# ---------------------------------------------------------------------------
# GET /{territory_id}/customers
# ---------------------------------------------------------------------------

@router.get("/{territory_id}/customers", response_model=PaginatedCustomerResponse)
def get_territory_customers(
    territory_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    t = db.query(Territory).filter(Territory.territory_id == territory_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Territory not found")

    q = db.query(CustomerMaster).filter(CustomerMaster.territory_id == territory_id)
    total = q.count()
    rows = (
        q.outerjoin(Hunter, Hunter.hunter_id == CustomerMaster.assigned_hunter_id)
         .with_entities(CustomerMaster, Hunter.name.label("hunter_name"))
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [
        CustomerListResponse(
            customer_id=c.customer_id,
            customer_code=c.customer_code,
            customer_name=c.customer_name,
            customer_type=c.customer_type,
            price_tier=c.price_tier,
            city=c.city,
            phone=c.phone,
            email=c.email,
            gst_number=c.gst_number,
            credit_limit=c.credit_limit,
            credit_days=c.credit_days,
            outstanding_balance=c.outstanding_balance,
            status=c.status,
            territory_id=c.territory_id,
            territory_name=t.name,
            assigned_hunter_id=c.assigned_hunter_id,
            hunter_name=hn,
        )
        for c, hn in rows
    ]
    return PaginatedCustomerResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{territory_id}/leads
# ---------------------------------------------------------------------------

@router.get("/{territory_id}/leads", response_model=PaginatedPartyResponse)
def get_territory_leads(
    territory_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    t = db.query(Territory).filter(Territory.territory_id == territory_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Territory not found")

    q = (
        db.query(PartyMaster)
          .filter(PartyMaster.territory_id == territory_id, PartyMaster.stage.in_(ACTIVE_STAGES))
    )
    total = q.count()
    rows = (
        q.outerjoin(Hunter, Hunter.hunter_id == PartyMaster.assigned_hunter_id)
         .with_entities(PartyMaster, Hunter.name.label("hunter_name"))
         .order_by(PartyMaster.last_activity_at.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [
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
        for p, hn in rows
    ]
    return PaginatedPartyResponse(items=items, total=total, skip=skip, limit=limit)
