from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, date

from ...core.activity_logger import _dec, _dt, _log
from ...core.database import get_db
from ...core.notification_service import NotificationService
from ...schemas import OrderApproveReq, OrderRejectReq
from ... import models
from ...models.users import User
from .auth import get_current_user

router = APIRouter()

_MGR_ID   = "MGR-001"
_MGR_NAME = "Sales Manager"


def _derived_status(o):
    """Derive order status from actual date columns — ignore the legacy 'status' field."""
    if o.rejected_at:
        return "REJECTED"
    if o.approved_at:
        return "APPROVED"
    return "PENDING_APPROVAL"


def _build_order_line(db, li):
    pm      = db.query(models.ProductMaster).filter(models.ProductMaster.product_id == li.product_id).first()
    gold    = db.query(models.SalesOrderLineGold).filter(models.SalesOrderLineGold.sol_id == li.sol_id).first()
    diamonds = db.query(models.SalesOrderLineDiamond).filter(models.SalesOrderLineDiamond.sol_id == li.sol_id).all()
    pricing = db.query(models.SalesOrderLinePricing).filter(models.SalesOrderLinePricing.sol_id == li.sol_id).first()
    discount = db.query(models.DiscountException).filter(models.DiscountException.exception_id == li.discount_id).first() if li.discount_id else None
    rule = db.query(models.DiscountRule).filter(models.DiscountRule.rule_id == discount.rule_id).first() if discount and discount.rule_id else None
    # Get order status for discount status derivation
    order = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == li.so_id).first()
    order_status = _derived_status(order) if order else "PENDING_APPROVAL"
    return {
        "sol_id": li.sol_id, "so_id": li.so_id, "product_id": li.product_id,
        "product_name": pm.product_name if pm else "", "design_code": pm.design_code if pm else "",
        "variant_sku": li.variant_sku, "quantity": li.quantity,
        "assign_vendor": li.assign_vendor, "item_status": li.item_status,
        "vendor_assignment_method": li.vendor_assignment_method, "discount_id": li.discount_id,
        "order_status": order_status,
        "discount": {
            "exception_id": discount.exception_id,
            "rule_id": discount.rule_id,
            "rule_name": rule.rule_name if rule else None,
            "requested_discount_pct": _dec(discount.requested_discount_pct),
            "allowed_discount_pct": _dec(discount.allowed_discount_pct),
            "approved_discount_pct": _dec(discount.approved_discount_pct),
            "reason": discount.reason,
            "decided_by": discount.decided_by,
            "status": discount.status,
        } if discount else None,
        "gold_detail": {
            "gold_kt": gold.gold_kt, "gold_rate_per_gm": _dec(gold.gold_rate_per_gm),
            "gross_weight": _dec(gold.gross_weight),
            "metal_weight_per_unit": _dec(gold.metal_weight_per_unit),
            "finding_per_unit": _dec(gold.finding_per_unit),
            "total_gold_weight_per_unit": _dec(gold.total_gold_weight_per_unit),
            "gold_amount_per_unit": _dec(gold.gold_amount_per_unit),
            "gold_colour": gold.gold_colour,
            "updated_at": _dt(gold.updated_at),
        } if gold else None,
        "diamond_details": [{
            "sol_id": d.sol_id, "diamond_line_no": d.diamond_line_no,
            "diamond_id": d.diamond_id, "shape": d.shape, "quality": d.quality,
            "pieces_per_unit": d.pieces_per_unit, "carats_per_unit": _dec(d.carats_per_unit),
            "pointer": _dec(d.pointer), "rate_per_carat": _dec(d.rate_per_carat),
            "size_mm": _dec(d.size_mm), "diamond_amount_per_unit": _dec(d.diamond_amount_per_unit),
            "updated_at": _dt(d.updated_at),
        } for d in diamonds],
        "pricing": {
            "quantity": pricing.quantity,
            "gold_amount_per_unit": _dec(pricing.gold_amount_per_unit),
            "making_charges_per_unit": _dec(pricing.making_charges_per_unit),
            "diamond_amount_per_unit": _dec(pricing.diamond_amount_per_unit),
            "base_price_per_unit": _dec(pricing.base_price_per_unit),
            "margin_pct": _dec(pricing.margin_pct),
            "selling_price_per_unit": _dec(pricing.selling_price_per_unit),
            "line_total": _dec(pricing.line_total),
        } if pricing else None,
    }


@router.get("")
def list_orders(
    derived_status: Optional[str] = None,
    hunter_id: Optional[str] = None,
    manager_id: Optional[str] = None,
    order_type: Optional[str] = "stack hunter app",
    search: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")

    q = db.query(models.SalesOrder).filter(models.SalesOrder.manager_id == manager.manager_id)
    
    if order_type: q = q.filter(models.SalesOrder.order_type == order_type)
    if derived_status == "APPROVED":
        q = q.filter(models.SalesOrder.approved_at.isnot(None), models.SalesOrder.rejected_at.is_(None))
    elif derived_status == "REJECTED":
        q = q.filter(models.SalesOrder.rejected_at.isnot(None))
    elif derived_status == "PENDING_APPROVAL":
        q = q.filter(models.SalesOrder.approved_at.is_(None), models.SalesOrder.rejected_at.is_(None))
    if hunter_id:  q = q.filter(models.SalesOrder.hunter_id == hunter_id)
    if search:     q = q.filter(models.SalesOrder.so_id.ilike(f"%{search}%"))
    if date_from:  q = q.filter(models.SalesOrder.order_date >= date_from)
    if date_to:    q = q.filter(models.SalesOrder.order_date <= date_to)
    total = q.count()
    orders = q.order_by(models.SalesOrder.updated_at.desc()).offset((page - 1) * limit).limit(limit).all()
    party_map  = {p.party_id: p for p in db.query(models.PartyMaster).all()}
    hunter_map = {h.hunter_id: h.name for h in db.query(models.Hunter).all()}
    items = [{
        "so_id": o.so_id, "order_date": _dt(o.order_date), "order_type": o.order_type,
        "status": o.status, "derived_status": _derived_status(o),
        "total_amount": _dec(o.total_amount),
        "customer_id": o.customer_id,
        "party_id": o.party_id,
        "party_name": party_map[o.party_id].party_name if o.party_id in party_map else None,
        "store_name": party_map[o.party_id].party_name if o.party_id in party_map else None,
        "city": party_map[o.party_id].city if o.party_id in party_map else None,
        "hunter_id": o.hunter_id, "hunter_name": hunter_map.get(o.hunter_id),
        "territory_id": o.territory_id,
        "manager_id": o.manager_id, "decided_by": o.decided_by,
        "submitted_at": _dt(o.submitted_at),
        "approved_at": _dt(o.approved_at), "rejected_at": _dt(o.rejected_at),
        "rejection_reason": o.rejection_reason,
        "updated_at": _dt(o.updated_at),
    } for o in orders]
    return {"total": total, "page": page, "limit": limit, "items": items}


@router.get("/{so_id}/activity-log")
def order_activity_log(so_id: str, db: Session = Depends(get_db)):
    # Try activity logs first
    logs = db.query(models.ActivityLog)\
        .filter(models.ActivityLog.entity_type == "ORDER",
                models.ActivityLog.entity_id == so_id)\
        .order_by(models.ActivityLog.timestamp.asc()).all()
    
    if logs:
        return [{"log_id": a.log_id, "id": a.log_id, "activity_id": a.log_id,
                 "action": a.action, "actor_name": a.actor_name,
                 "actor_role": a.actor_role, "note": a.note,
                 "timestamp": _dt(a.timestamp)} for a in logs]
    
    # Build trail from order data + approvals if no activity logs
    order = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == so_id).first()
    if not order:
        return []
    
    trail = []
    hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == order.hunter_id).first() if order.hunter_id else None
    
    # Submitted event
    if order.submitted_at:
        trail.append({
            "log_id": f"{so_id}-SUBMITTED",
            "id": f"{so_id}-SUBMITTED",
            "activity_id": f"{so_id}-SUBMITTED",
            "action": "SUBMITTED",
            "actor_name": hunter.name if hunter else "Hunter",
            "actor_role": "HUNTER",
            "note": "Order submitted for approval",
            "timestamp": _dt(order.submitted_at)
        })
    
    # Approval events from OrderApproval records
    approvals = db.query(models.OrderApproval).filter(
        models.OrderApproval.so_id == so_id
    ).order_by(models.OrderApproval.created_at.asc()).all()
    
    for appr in approvals:
        action_map = {
            "APPROVED": "APPROVED",
            "REJECTED": "REJECTED",
            "REWORK": "REWORK"
        }
        action = action_map.get(appr.action, appr.action)
        manager = db.query(models.Manager).filter(models.Manager.manager_id == appr.approver_id).first() if appr.approver_id else None
        
        trail.append({
            "log_id": f"{so_id}-{appr.approval_id}",
            "id": f"{so_id}-{appr.approval_id}",
            "activity_id": f"{so_id}-{appr.approval_id}",
            "action": action,
            "actor_name": manager.manager_name if manager else (appr.approver_id or "Manager"),
            "actor_role": "MANAGER",
            "note": appr.decision_reason or appr.remarks,
            "timestamp": _dt(appr.decided_at or appr.created_at)
        })
    
    # Fallback: if no approvals records but order has approval/rejection data
    if not approvals:
        manager = db.query(models.Manager).filter(models.Manager.manager_id == order.decided_by).first() if order.decided_by else None
        
        if order.approved_at:
            trail.append({
                "log_id": f"{so_id}-APPROVED",
                "id": f"{so_id}-APPROVED",
                "activity_id": f"{so_id}-APPROVED",
                "action": "APPROVED",
                "actor_name": manager.manager_name if manager else (order.decided_by or "Manager"),
                "actor_role": "MANAGER",
                "note": None,
                "timestamp": _dt(order.approved_at)
            })
        elif order.rejected_at:
            trail.append({
                "log_id": f"{so_id}-REJECTED",
                "id": f"{so_id}-REJECTED",
                "activity_id": f"{so_id}-REJECTED",
                "action": "REJECTED",
                "actor_name": manager.manager_name if manager else (order.decided_by or "Manager"),
                "actor_role": "MANAGER",
                "note": order.rejection_reason,
                "timestamp": _dt(order.rejected_at)
            })
    
    return trail


@router.get("/{so_id}/approvals")
def order_approvals(so_id: str, db: Session = Depends(get_db)):
    records = db.query(models.OrderApproval)\
        .filter(models.OrderApproval.so_id == so_id)\
        .order_by(models.OrderApproval.created_at.asc()).all()
    return [{
        "approval_id": r.approval_id,
        "id": r.approval_id,
        "so_id": r.so_id,
        "approval_type": r.approval_type,
        "action": r.action,
        "requested_by": r.requested_by,
        "approver_id": r.approver_id,
        "order_total": _dec(r.order_total),
        "max_discount_pct": _dec(r.max_discount_pct),
        "approver_limit": _dec(r.approver_limit),
        "decision_reason": r.decision_reason,
        "remarks": r.remarks,
        "decided_at": _dt(r.decided_at),
        "created_at": _dt(r.created_at),
    } for r in records]


@router.get("/{so_id}")
def get_order_detail(so_id: str, db: Session = Depends(get_db)):
    o = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == so_id).first()
    if not o: raise HTTPException(404, "Order not found")
    party   = db.query(models.PartyMaster).filter(models.PartyMaster.party_id == o.party_id).first()
    hunter  = db.query(models.Hunter).filter(models.Hunter.hunter_id == o.hunter_id).first()
    lines   = db.query(models.SalesOrderLine).filter(models.SalesOrderLine.so_id == so_id).all()
    line_items = []
    for li in lines:
        fallback_line = {"sol_id": li.sol_id, "so_id": li.so_id,
                         "product_id": li.product_id, "variant_sku": li.variant_sku,
                         "quantity": li.quantity, "assign_vendor": li.assign_vendor,
                         "item_status": li.item_status,
                         "vendor_assignment_method": li.vendor_assignment_method,
                         "discount_id": li.discount_id}
        try:
            line_items.append(_build_order_line(db, li))
        except Exception as e:
            import traceback; traceback.print_exc()
            db.rollback()
            line_items.append({**fallback_line, "error": str(e)})
    return {
        "so_id": o.so_id, "order_date": _dt(o.order_date), "order_type": o.order_type,
        "status": o.status, "derived_status": _derived_status(o),
        "total_amount": _dec(o.total_amount),
        "customer_id": o.customer_id, "party_id": o.party_id,
        "hunter_id": o.hunter_id, "territory_id": o.territory_id,
        "manager_id": o.manager_id, "decided_by": o.decided_by,
        "submitted_at": _dt(o.submitted_at),
        "approved_at": _dt(o.approved_at), "rejected_at": _dt(o.rejected_at),
        "rejection_reason": o.rejection_reason,
        "customer": {"party_id": party.party_id, "party_name": party.party_name,
                     "store_name": party.party_name,
                     "city": party.city, "party_type": party.party_type} if party else None,
        "party": {"party_id": party.party_id, "party_name": party.party_name,
                  "city": party.city} if party else None,
        "hunter": {"hunter_id": hunter.hunter_id, "name": hunter.name,
                   "area": hunter.primary_city,
                   "primary_city": hunter.primary_city} if hunter else None,
        "line_items": line_items,
    }


@router.put("/{so_id}/approve")
def approve_order(so_id: str, req: OrderApproveReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    o = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == so_id).first()
    if not o: raise HTTPException(404, "Not found")
    
    current_manager_id = current_user.linked_entity_id or o.manager_id or _MGR_ID
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_manager_id).first()
    o.status      = "APPROVED"
    o.approved_at = datetime.utcnow()
    o.rejected_at = None
    o.rejection_reason = None
    o.updated_at = datetime.utcnow()
    o.decided_by  = current_manager_id
    # sales_order does not currently have approved_by, approved_discount_pct, or approval_remarks columns.
    # Keep approval metadata in order_approvals until the table/model is extended intentionally.
    # o.approved_by = current_manager_id or _MGR_ID
    # if req.approved_discount_pct is not None:
    #     o.approved_discount_pct = req.approved_discount_pct
    # if req.remarks:
    #     o.approval_remarks = req.remarks
    decision_reason = req.decision_reason
    now = datetime.utcnow()
    db.add(models.OrderApproval(
        so_id=so_id,
        approval_type="ORDER_APPROVAL",
        action="APPROVED",
        requested_by=o.hunter_id,
        approver_id=current_manager_id,
        order_total=o.total_amount, decision_reason=decision_reason,
        max_discount_pct=manager.discount_cap_pct if manager else None,
        approver_limit=manager.approval_limit if manager else None,
        remarks=decision_reason,
        decided_at=now, created_at=now
    ))
    _log(db, "ORDER", so_id, "APPROVED", note=decision_reason)
    
    # Auto-approve linked discount exceptions
    discount_exceptions = db.query(models.DiscountException).filter(
        models.DiscountException.so_id == so_id,
        models.DiscountException.status.in_(["PENDING", "REQUESTED"])
    ).all()
    for de in discount_exceptions:
        de.status = "APPROVED"
        de.approved_discount_pct = de.requested_discount_pct
        de.decided_by = current_manager_id
        de.decided_at = now
        de.decision_remarks = f"Auto-approved via order approval: {decision_reason or 'Order approved'}"
    
    # Get customer name for notification
    customer = db.query(models.PartyMaster).filter(models.PartyMaster.party_id == o.party_id).first()
    
    if o.hunter_id:
        manager_name = manager.manager_name if manager else "Manager"

        NotificationService.notify_order_approved(
            db=db,
            hunter_id=o.hunter_id,
            order_id=so_id,
            customer_name=customer.party_name if customer else "Customer",
            approved_by=manager_name,
            sender_id=current_manager_id,
            send_email=True
        )
    
    db.commit()
    return {"message": "Order approved"}


@router.put("/{so_id}/reject")
def reject_order(so_id: str, req: OrderRejectReq, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    o = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == so_id).first()
    if not o: raise HTTPException(404, "Not found")
    
    current_manager_id = current_user.linked_entity_id or o.manager_id or _MGR_ID
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_manager_id).first()
    reason = req.rejection_reason or req.remarks
    o.status           = "REJECTED"
    o.approved_at      = None
    o.rejected_at      = datetime.utcnow()
    o.updated_at       = datetime.utcnow()
    o.decided_by       = current_manager_id
    o.rejection_reason = reason
    now = datetime.utcnow()
    db.add(models.OrderApproval(
        so_id=so_id,
        approval_type="ORDER_APPROVAL",
        action="REJECTED",
        requested_by=o.hunter_id,
        approver_id=current_manager_id,
        order_total=o.total_amount, decision_reason=reason,
        max_discount_pct=manager.discount_cap_pct if manager else None,
        approver_limit=manager.approval_limit if manager else None,
        remarks=req.remarks,
        decided_at=now, created_at=now
    ))
    _log(db, "ORDER", so_id, "REJECTED", note=reason)
    
    # Auto-reject linked discount exceptions
    discount_exceptions = db.query(models.DiscountException).filter(
        models.DiscountException.so_id == so_id,
        models.DiscountException.status.in_(["PENDING", "REQUESTED", "APPROVED"])
    ).all()
    for de in discount_exceptions:
        de.status = "REJECTED"
        de.decided_by = current_manager_id
        de.decided_at = now
        de.decision_remarks = f"Auto-rejected via order rejection: {reason or 'Order rejected'}"
    
    # Get customer name for notification
    customer = db.query(models.PartyMaster).filter(models.PartyMaster.party_id == o.party_id).first()
    
    if o.hunter_id:
        manager_name = manager.manager_name if manager else "Manager"

        NotificationService.notify_order_rejected(
            db=db,
            hunter_id=o.hunter_id,
            order_id=so_id,
            customer_name=customer.party_name if customer else "Customer",
            rejected_by=manager_name,
            reason=reason,
            sender_id=current_manager_id,
            send_email=True
        )
    
    db.commit()
    return {"message": "Rejected"}


@router.put("/{so_id}/rework")
def rework_order(so_id: str, req: OrderRejectReq, db: Session = Depends(get_db)):
    o = db.query(models.SalesOrder).filter(models.SalesOrder.so_id == so_id).first()
    if not o: raise HTTPException(404, "Not found")
    reason = req.rejection_reason or req.remarks
    o.status           = "REWORK"
    o.rejected_at      = datetime.utcnow()
    o.updated_at       = datetime.utcnow()
    o.decided_by       = _MGR_ID
    o.rejection_reason = reason
    now = datetime.utcnow()
    db.add(models.OrderApproval(
        so_id=so_id, action="REWORK", approver_id=_MGR_ID,
        order_total=o.total_amount,
        decision_reason=req.decision_reason,
        remarks=reason,
        decided_at=now, created_at=now
    ))
    _log(db, "ORDER", so_id, "REWORK", note=reason)
    
    # Reset linked discount exceptions to pending for rework
    discount_exceptions = db.query(models.DiscountException).filter(
        models.DiscountException.so_id == so_id
    ).all()
    for de in discount_exceptions:
        de.status = "PENDING"
        de.approved_discount_pct = None
        de.decided_by = None
        de.decided_at = None
        de.decision_remarks = f"Reset for rework: {reason or 'Order sent for rework'}"
    
    db.commit()
    return {"message": "Rework requested"}
