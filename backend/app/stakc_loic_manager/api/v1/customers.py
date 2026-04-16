"""
Customer management endpoints.

Routes (prefix /api/v1/manager/customers):
  GET  /                — list customers (filtered, paginated)
  GET  /{customer_id}   — customer detail with orders, invoices, linked party
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.customer import CustomerMaster
from app.stakc_loic_manager.models.sales_order import SalesOrder
from app.stakc_loic_manager.models.analytics import SalesInvoice
from app.stakc_loic_manager.models.assignment import PartyAssignment
from app.stakc_loic_manager.schemas.customer_schemas import (
    CustomerListResponse,
    CustomerDetailResponse,
    PaginatedCustomerResponse,
    CustomerOrderItem,
    CustomerInvoiceItem,
    CustomerPartyInfo,
)
from app.stakc_loic_manager.schemas.party_schemas import AssignmentHistoryItem

router = APIRouter()


# ---------------------------------------------------------------------------
# GET /  — list customers
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedCustomerResponse)
def list_customers(
    city: Optional[str] = Query(None),
    cust_status: Optional[str] = Query(None, alias="status"),
    territory_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(CustomerMaster)

    if city:
        q = q.filter(CustomerMaster.city.ilike(f"%{city}%"))
    if cust_status:
        q = q.filter(CustomerMaster.status == cust_status)
    if territory_id:
        q = q.filter(CustomerMaster.territory_id == territory_id)
    if search:
        q = q.filter(
            or_(
                CustomerMaster.customer_name.ilike(f"%{search}%"),
                CustomerMaster.customer_code.ilike(f"%{search}%"),
                CustomerMaster.gst_number.ilike(f"%{search}%"),
            )
        )

    total = q.count()
    rows = (
        q.outerjoin(Territory, Territory.territory_id == CustomerMaster.territory_id)
         .outerjoin(Hunter, Hunter.hunter_id == CustomerMaster.assigned_hunter_id)
         .with_entities(
             CustomerMaster,
             Territory.name.label("territory_name"),
             Hunter.name.label("hunter_name"),
         )
         .order_by(CustomerMaster.customer_name)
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
            territory_name=tn,
            assigned_hunter_id=c.assigned_hunter_id,
            hunter_name=hn,
        )
        for c, tn, hn in rows
    ]
    return PaginatedCustomerResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{customer_id}  — full customer detail
# ---------------------------------------------------------------------------

@router.get("/{customer_id}", response_model=CustomerDetailResponse)
def get_customer_detail(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = db.query(CustomerMaster).filter(CustomerMaster.customer_id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Joined names
    territory = db.query(Territory).filter(Territory.territory_id == c.territory_id).first() if c.territory_id else None
    hunter = db.query(Hunter).filter(Hunter.hunter_id == c.assigned_hunter_id).first() if c.assigned_hunter_id else None

    # Orders
    order_rows = (
        db.query(SalesOrder)
          .filter(SalesOrder.customer_id == customer_id)
          .order_by(SalesOrder.submitted_at.desc())
          .limit(20)
          .all()
    )
    orders = [
        CustomerOrderItem(
            so_id=o.so_id,
            order_date=o.order_date,
            status=o.status,
            total_amount=o.total_amount,
            order_type=o.order_type,
            submitted_at=o.submitted_at,
        )
        for o in order_rows
    ]

    # Invoices
    invoice_rows = (
        db.query(SalesInvoice)
          .filter(SalesInvoice.customer_id == customer_id)
          .order_by(SalesInvoice.invoice_date.desc())
          .limit(20)
          .all()
    )
    invoices = [
        CustomerInvoiceItem(
            sinv_id=i.sinv_id,
            invoice_date=i.invoice_date,
            total_invoice_value=i.total_invoice_value,
            payment_status=i.payment_status,
            amount_received=i.amount_received,
            balance_due=i.balance_due,
        )
        for i in invoice_rows
    ]

    # Linked party record
    party = None
    if c.party_id:
        p = db.query(PartyMaster).filter(PartyMaster.party_id == c.party_id).first()
        if p:
            party = CustomerPartyInfo(
                party_id=p.party_id,
                stage=p.stage,
                last_activity_at=p.last_activity_at,
                created_at=p.created_at,
                lost_reason=p.lost_reason,
                source=p.source,
            )

    # Assignment history (via party_id)
    assignment_history = []
    if c.party_id:
        assign_rows = (
            db.query(PartyAssignment)
              .filter(PartyAssignment.party_id == c.party_id)
              .order_by(PartyAssignment.assigned_from.desc())
              .all()
        )
        assignment_history = [
            AssignmentHistoryItem(
                assignment_id=a.assignment_id,
                hunter_id=a.hunter_id,
                role_type=a.role_type,
                assigned_from=a.assigned_from,
                assigned_to=a.assigned_to,
                is_current=a.is_current,
                reason=a.reason,
            )
            for a in assign_rows
        ]

    return CustomerDetailResponse(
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
        territory_name=territory.name if territory else None,
        assigned_hunter_id=c.assigned_hunter_id,
        hunter_name=hunter.name if hunter else None,
        contact_person=c.contact_person,
        margin_pct=c.margin_pct,
        source=c.source,
        stage=c.stage,
        party_id=c.party_id,
        manual_override=c.manual_override,
        orders=orders,
        invoices=invoices,
        party=party,
        assignment_history=assignment_history,
    )
