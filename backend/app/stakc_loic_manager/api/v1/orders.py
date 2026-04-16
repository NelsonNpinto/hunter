"""
Sales order management endpoints.

Routes (all prefixed /api/v1/manager/orders):
  GET  /                         — list orders (filtered, paginated)
  GET  /{so_id}                  — CRITICAL: full order detail with nested lines
  GET  /{so_id}/approval-trail   — approval history for an order
  PUT  /{so_id}/approve          — approve order (checks approval_limit)
  PUT  /{so_id}/reject           — reject order
  PUT  /{so_id}/rework           — send back for rework
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.manager import Manager
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.sales_order import (
    SalesOrder,
    SalesOrderLine,
    SalesOrderLineGold,
    SalesOrderLineDiamond,
    SalesOrderLinePricing,
    SalesOrderPayments,
)
from app.stakc_loic_manager.models.product import ProductMaster
from app.stakc_loic_manager.models.audit import ActivityLog, OrderApproval
from app.stakc_loic_manager.schemas.order_schemas import (
    OrderListResponse,
    OrderDetailResponse,
    PaginatedOrderResponse,
    ApprovalTrailItem,
    OrderLineItem,
    GoldDetail,
    DiamondDetail,
    PricingDetail,
    CustomerInfo,
    HunterInfo,
    PaymentInfo,
    OrderApproveRequest,
    OrderRejectRequest,
    OrderReworkRequest,
)

router = APIRouter()

APPROVABLE_STATUSES = ("PENDING_APPROVAL", "SUBMITTED")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _log_activity(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    actor: User,
    note: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
):
    db.add(ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor.user_id,
        actor_role=actor.user_role or "",
        actor_name=actor.full_name or actor.username or "",
        old_value=old_value,
        new_value=new_value,
        note=note,
        timestamp=datetime.utcnow(),
    ))


def _build_order_list_row(o: SalesOrder, customer_name, hunter_name, territory_name) -> OrderListResponse:
    return OrderListResponse(
        so_id=o.so_id,
        order_date=o.order_date,
        customer_name=customer_name,
        hunter_name=hunter_name,
        order_type=o.order_type,
        status=o.status,
        total_amount=o.total_amount,
        submitted_at=o.submitted_at,
        territory_name=territory_name,
    )


# ---------------------------------------------------------------------------
# GET /  — list orders
# ---------------------------------------------------------------------------

@router.get("/", response_model=PaginatedOrderResponse)
def list_orders(
    order_status: Optional[str] = Query(None, alias="status"),
    hunter_id: Optional[str] = Query(None),
    territory_id: Optional[str] = Query(None),
    customer_id: Optional[str] = Query(None),
    party_id: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    q = db.query(SalesOrder)

    if manager_id:
        q = q.filter(SalesOrder.manager_id == manager_id)
    if order_status:
        q = q.filter(SalesOrder.status == order_status)
    if hunter_id:
        q = q.filter(SalesOrder.hunter_id == hunter_id)
    if territory_id:
        q = q.filter(SalesOrder.territory_id == territory_id)
    if customer_id:
        q = q.filter(SalesOrder.customer_id == customer_id)
    if party_id:
        q = q.filter(SalesOrder.party_id == party_id)
    if date_from:
        q = q.filter(SalesOrder.order_date >= date_from)
    if date_to:
        q = q.filter(SalesOrder.order_date <= date_to)

    total = q.count()
    rows = (
        q.outerjoin(PartyMaster, PartyMaster.party_id == SalesOrder.party_id)
         .outerjoin(Hunter, Hunter.hunter_id == SalesOrder.hunter_id)
         .outerjoin(Territory, Territory.territory_id == SalesOrder.territory_id)
         .with_entities(
             SalesOrder,
             PartyMaster.party_name.label("customer_name"),
             Hunter.name.label("hunter_name"),
             Territory.name.label("territory_name"),
         )
         .order_by(SalesOrder.submitted_at.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    items = [_build_order_list_row(o, cn, hn, tn) for o, cn, hn, tn in rows]
    return PaginatedOrderResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# GET /{so_id}/approval-trail  (MUST be before /{so_id})
# ---------------------------------------------------------------------------

@router.get("/{so_id}/approval-trail", response_model=list[ApprovalTrailItem])
def get_approval_trail(
    so_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(SalesOrder).filter(SalesOrder.so_id == so_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    approvals = (
        db.query(OrderApproval)
          .filter(OrderApproval.so_id == so_id)
          .order_by(OrderApproval.created_at.asc())
          .all()
    )
    result = []
    for a in approvals:
        mgr = db.query(Manager).filter(Manager.manager_id == a.approver_id).first() if a.approver_id else None
        result.append(ApprovalTrailItem(
            approval_id=a.approval_id,
            action=a.action,
            approver_id=a.approver_id,
            approver_name=mgr.manager_name if mgr else None,
            remarks=a.remarks,
            decision_reason=a.decision_reason,
            order_total=a.order_total,
            approver_limit=a.approver_limit,
            decided_at=a.decided_at,
            created_at=a.created_at,
        ))
    return result


# ---------------------------------------------------------------------------
# GET /{so_id}  — CRITICAL full detail endpoint
# ---------------------------------------------------------------------------

@router.get("/{so_id}", response_model=OrderDetailResponse)
def get_order_detail(
    so_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(SalesOrder).filter(SalesOrder.so_id == so_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # -- Joined info
    party = db.query(PartyMaster).filter(PartyMaster.party_id == order.party_id).first() if order.party_id else None
    hunter = db.query(Hunter).filter(Hunter.hunter_id == order.hunter_id).first() if order.hunter_id else None
    territory = db.query(Territory).filter(Territory.territory_id == order.territory_id).first() if order.territory_id else None

    # -- Payment
    payment_row = db.query(SalesOrderPayments).filter(SalesOrderPayments.so_id == so_id).first()
    payment = PaymentInfo(
        payment_status=payment_row.payment_status,
        payment_paid_amount=payment_row.payment_paid_amount,
        payment_due_amount=payment_row.payment_due_amount,
        payment_method=payment_row.payment_method,
        credit_days=payment_row.credit_days,
        credit_due_date=payment_row.credit_due_date,
    ) if payment_row else None

    # -- Approval trail
    approvals = (
        db.query(OrderApproval)
          .filter(OrderApproval.so_id == so_id)
          .order_by(OrderApproval.created_at.asc())
          .all()
    )
    approval_trail = []
    for a in approvals:
        mgr = db.query(Manager).filter(Manager.manager_id == a.approver_id).first() if a.approver_id else None
        approval_trail.append(ApprovalTrailItem(
            approval_id=a.approval_id,
            action=a.action,
            approver_id=a.approver_id,
            approver_name=mgr.manager_name if mgr else None,
            remarks=a.remarks,
            decision_reason=a.decision_reason,
            order_total=a.order_total,
            approver_limit=a.approver_limit,
            decided_at=a.decided_at,
            created_at=a.created_at,
        ))

    # -- Line items
    lines = db.query(SalesOrderLine).filter(SalesOrderLine.so_id == so_id).all()
    total_gold_weight = 0.0
    total_diamond_carats = 0.0
    grand_total = 0.0
    line_items = []

    for line in lines:
        # Gold
        gold_row = db.query(SalesOrderLineGold).filter(SalesOrderLineGold.sol_id == line.sol_id).first()
        gold = None
        if gold_row:
            qty = line.quantity or 1
            total_gold_weight += (gold_row.gross_weight_per_unit or 0) * qty
            gold = GoldDetail(
                gold_kt=gold_row.gold_kt,
                gold_rate_per_gm=gold_row.gold_rate_per_gm,
                metal_weight_per_unit=gold_row.metal_weight_per_unit,
                finding_per_unit=gold_row.finding_per_unit,
                gross_weight_per_unit=gold_row.gross_weight_per_unit,
                gold_amount_per_unit=gold_row.gold_amount_per_unit,
                gold_colour=gold_row.gold_colour,
                gross_weight=gold_row.gross_weight,
            )

        # Diamonds
        diamond_rows = (
            db.query(SalesOrderLineDiamond)
              .filter(SalesOrderLineDiamond.sol_id == line.sol_id)
              .all()
        )
        diamonds = []
        for d in diamond_rows:
            qty = line.quantity or 1
            total_diamond_carats += (d.carats_per_unit or 0) * qty
            diamonds.append(DiamondDetail(
                diamond_line_no=d.diamond_line_no,
                pieces_per_unit=d.pieces_per_unit,
                carats_per_unit=d.carats_per_unit,
                diamond_amount_per_unit=d.diamond_amount_per_unit,
                diamond_id=d.diamond_id,
                pointer=d.pointer,
                rate_per_carat=d.rate_per_carat,
                shape=d.shape,
                quality=d.quality,
                size_mm=d.size_mm,
            ))

        # Pricing
        pricing_row = db.query(SalesOrderLinePricing).filter(SalesOrderLinePricing.sol_id == line.sol_id).first()
        pricing = None
        if pricing_row:
            grand_total += pricing_row.line_total or 0
            pricing = PricingDetail(
                gold_amount_per_unit=pricing_row.gold_amount_per_unit,
                making_charges_per_unit=pricing_row.making_charges_per_unit,
                diamond_amount_per_unit=pricing_row.diamond_amount_per_unit,
                base_price_per_unit=pricing_row.base_price_per_unit,
                margin_pct=pricing_row.margin_pct,
                selling_price_per_unit=pricing_row.selling_price_per_unit,
                final_amount=pricing_row.final_amount,
                line_total=pricing_row.line_total,
            )

        # Product name
        product = db.query(ProductMaster).filter(ProductMaster.product_id == line.product_id).first() if line.product_id else None

        line_items.append(OrderLineItem(
            sol_id=line.sol_id,
            variant_sku=line.variant_sku,
            product_id=line.product_id,
            product_name=product.product_name if product else None,
            design_code=product.design_code if product else None,
            quantity=line.quantity,
            item_status=line.item_status,
            gold=gold,
            diamonds=diamonds,
            pricing=pricing,
        ))

    customer_info = CustomerInfo(
        customer_id=order.customer_id,
        customer_name=party.party_name if party else None,
        city=party.city if party else None,
        gst_number=party.gst_number if party else None,
        credit_status=payment_row.payment_status if payment_row else None,
    ) if party or order.customer_id else None

    hunter_info = HunterInfo(
        hunter_id=hunter.hunter_id,
        name=hunter.name,
        region=hunter.region,
    ) if hunter else None

    return OrderDetailResponse(
        so_id=order.so_id,
        order_date=order.order_date,
        customer_name=party.party_name if party else None,
        hunter_name=hunter.name if hunter else None,
        order_type=order.order_type,
        status=order.status,
        total_amount=order.total_amount,
        submitted_at=order.submitted_at,
        territory_name=territory.name if territory else None,
        customer=customer_info,
        hunter=hunter_info,
        line_items=line_items,
        payment=payment,
        approval_trail=approval_trail,
        total_gold_weight=round(total_gold_weight, 4),
        total_diamond_carats=round(total_diamond_carats, 4),
        grand_total=round(grand_total, 2),
    )


# ---------------------------------------------------------------------------
# PUT /{so_id}/approve
# ---------------------------------------------------------------------------

@router.put("/{so_id}/approve")
def approve_order(
    so_id: str,
    body: OrderApproveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(SalesOrder).filter(SalesOrder.so_id == so_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in APPROVABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Order status is '{order.status}'. Only PENDING_APPROVAL or SUBMITTED orders can be approved.",
        )

    manager_id = get_manager_id(current_user)
    if not manager_id:
        raise HTTPException(status_code=403, detail="Only managers can approve orders")

    manager = db.query(Manager).filter(Manager.manager_id == manager_id).first()
    if not manager:
        raise HTTPException(status_code=403, detail="Manager profile not found")
    if manager.approval_limit is not None and order.total_amount is not None:
        if order.total_amount > manager.approval_limit:
            raise HTTPException(
                status_code=403,
                detail=f"Order total ₹{order.total_amount:,.2f} exceeds your approval limit of ₹{manager.approval_limit:,.2f}",
            )

    now = datetime.utcnow()

    # 1. Update order
    order.status = "APPROVED"
    order.approved_at = now
    order.decided_by = manager_id
    order.updated_at = now

    # 2. Insert order_approvals
    db.add(OrderApproval(
        so_id=so_id,
        approval_type="MANAGER_APPROVAL",
        action="APPROVED",
        approver_id=manager_id,
        order_total=order.total_amount,
        approver_limit=manager.approval_limit,
        remarks=body.remarks,
        decided_at=now,
    ))

    # 3. Log activity
    _log_activity(
        db, "ORDER", so_id, "APPROVED", current_user,
        old_value="PENDING_APPROVAL", new_value="APPROVED",
        note=body.remarks,
    )

    db.commit()
    return {"message": "Order approved successfully"}


# ---------------------------------------------------------------------------
# PUT /{so_id}/reject
# ---------------------------------------------------------------------------

@router.put("/{so_id}/reject")
def reject_order(
    so_id: str,
    body: OrderRejectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(SalesOrder).filter(SalesOrder.so_id == so_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in APPROVABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Order status is '{order.status}'. Cannot reject at this stage.",
        )

    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()

    # 1. Update order
    order.status = "REJECTED"
    order.rejected_at = now
    order.decided_by = manager_id
    order.rejection_reason = body.rejection_reason
    order.updated_at = now

    # 2. Insert order_approvals
    db.add(OrderApproval(
        so_id=so_id,
        approval_type="MANAGER_APPROVAL",
        action="REJECTED",
        approver_id=manager_id,
        order_total=order.total_amount,
        decision_reason=body.rejection_reason,
        remarks=body.remarks,
        decided_at=now,
    ))

    # 3. Log activity
    _log_activity(
        db, "ORDER", so_id, "REJECTED", current_user,
        old_value="PENDING_APPROVAL", new_value="REJECTED",
        note=f"{body.rejection_reason} | {body.remarks}",
    )

    db.commit()
    return {"message": "Order rejected"}


# ---------------------------------------------------------------------------
# PUT /{so_id}/rework
# ---------------------------------------------------------------------------

@router.put("/{so_id}/rework")
def rework_order(
    so_id: str,
    body: OrderReworkRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(SalesOrder).filter(SalesOrder.so_id == so_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in APPROVABLE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Order status is '{order.status}'. Cannot request rework at this stage.",
        )

    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()

    # 1. Update order
    order.status = "REWORK"
    order.updated_at = now

    # 2. Insert order_approvals
    db.add(OrderApproval(
        so_id=so_id,
        approval_type="MANAGER_APPROVAL",
        action="REWORK_REQUESTED",
        approver_id=manager_id,
        order_total=order.total_amount,
        remarks=body.remarks,
        decided_at=now,
    ))

    # 3. Log activity
    _log_activity(
        db, "ORDER", so_id, "REWORK_REQUESTED", current_user,
        old_value="PENDING_APPROVAL", new_value="REWORK",
        note=body.remarks,
    )

    db.commit()
    return {"message": "Order sent back for rework"}
