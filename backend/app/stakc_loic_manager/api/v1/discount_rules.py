"""
Discount rule and exception endpoints.

Routes (prefix /api/v1/manager — note: no sub-prefix, paths are explicit):
  GET    /discount-rules                         — list rules
  POST   /discount-rules                         — create rule
  PUT    /discount-rules/{rule_id}               — update rule
  DELETE /discount-rules/{rule_id}               — soft-delete rule
  GET    /discount-exceptions                    — list pending exceptions
  PUT    /discount-exceptions/{exception_id}/decide — approve/reject exception
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user, get_manager_id
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.audit import ActivityLog
from app.stakc_loic_manager.models.discount import DiscountRule, DiscountException
from app.stakc_loic_manager.schemas.discount_schemas import (
    DiscountRuleResponse,
    DiscountRuleCreateRequest,
    DiscountRuleUpdateRequest,
    PaginatedDiscountRuleResponse,
    DiscountExceptionResponse,
    PaginatedDiscountExceptionResponse,
    DiscountExceptionDecideRequest,
)

router = APIRouter()


def _log(db, entity_type, entity_id, action, actor, note=None):
    db.add(ActivityLog(
        entity_type=entity_type,
        entity_id=str(entity_id),
        action=action,
        actor_id=actor.user_id,
        actor_role=actor.user_role or "",
        actor_name=actor.full_name or actor.username or "",
        note=note,
        timestamp=datetime.utcnow(),
    ))


# ---------------------------------------------------------------------------
# GET /discount-rules
# ---------------------------------------------------------------------------

@router.get("/discount-rules", response_model=PaginatedDiscountRuleResponse)
def list_discount_rules(
    scope_type: Optional[str] = Query(None),
    rule_status: Optional[str] = Query(None, alias="status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(DiscountRule)
    if scope_type:
        q = q.filter(DiscountRule.scope_type == scope_type)
    if rule_status and rule_status != "ALL":
        q = q.filter(DiscountRule.status == rule_status)
    elif not rule_status:
        q = q.filter(DiscountRule.status == "ACTIVE")

    total = q.count()
    rules = q.order_by(DiscountRule.priority, DiscountRule.created_at.desc()).offset(skip).limit(limit).all()
    items = [DiscountRuleResponse.model_validate(r) for r in rules]
    return PaginatedDiscountRuleResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# POST /discount-rules
# ---------------------------------------------------------------------------

@router.post("/discount-rules", status_code=201, response_model=DiscountRuleResponse)
def create_discount_rule(
    body: DiscountRuleCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    manager_id = get_manager_id(current_user)
    rule = DiscountRule(
        rule_name=body.rule_name,
        scope_type=body.scope_type,
        scope_reference_id=body.scope_reference_id,
        max_discount_pct=body.max_discount_pct,
        approval_threshold_pct=body.approval_threshold_pct,
        min_margin_pct=body.min_margin_pct,
        effective_from=body.effective_from,
        effective_to=body.effective_to,
        priority=body.priority or 1,
        created_by=manager_id or current_user.user_id,
        status="ACTIVE",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(rule)
    db.flush()  # get rule_id before commit

    _log(db, "DISCOUNT_RULE", rule.rule_id, "CREATED", current_user,
         note=f"Rule '{body.rule_name}' created, max_discount={body.max_discount_pct}%")
    db.commit()
    db.refresh(rule)
    return DiscountRuleResponse.model_validate(rule)


# ---------------------------------------------------------------------------
# PUT /discount-rules/{rule_id}
# ---------------------------------------------------------------------------

@router.put("/discount-rules/{rule_id}", response_model=DiscountRuleResponse)
def update_discount_rule(
    rule_id: int,
    body: DiscountRuleUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rule = db.query(DiscountRule).filter(DiscountRule.rule_id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Discount rule not found")

    if body.rule_name is not None:
        rule.rule_name = body.rule_name
    if body.max_discount_pct is not None:
        rule.max_discount_pct = body.max_discount_pct
    if body.approval_threshold_pct is not None:
        rule.approval_threshold_pct = body.approval_threshold_pct
    if body.min_margin_pct is not None:
        rule.min_margin_pct = body.min_margin_pct
    if body.effective_from is not None:
        rule.effective_from = body.effective_from
    if body.effective_to is not None:
        rule.effective_to = body.effective_to
    if body.priority is not None:
        rule.priority = body.priority
    rule.updated_at = datetime.utcnow()

    _log(db, "DISCOUNT_RULE", rule_id, "UPDATED", current_user)
    db.commit()
    db.refresh(rule)
    return DiscountRuleResponse.model_validate(rule)


# ---------------------------------------------------------------------------
# DELETE /discount-rules/{rule_id}  — soft delete
# ---------------------------------------------------------------------------

@router.delete("/discount-rules/{rule_id}")
def delete_discount_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rule = db.query(DiscountRule).filter(DiscountRule.rule_id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Discount rule not found")

    rule.status = "INACTIVE"
    rule.updated_at = datetime.utcnow()
    _log(db, "DISCOUNT_RULE", rule_id, "DEACTIVATED", current_user)
    db.commit()
    return {"message": "Discount rule deactivated"}


# ---------------------------------------------------------------------------
# GET /discount-exceptions
# ---------------------------------------------------------------------------

@router.get("/discount-exceptions", response_model=PaginatedDiscountExceptionResponse)
def list_discount_exceptions(
    exc_status: Optional[str] = Query(None, alias="status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(DiscountException)
    if exc_status:
        q = q.filter(DiscountException.status == exc_status)
    else:
        q = q.filter(DiscountException.status == "PENDING")

    total = q.count()
    rows = q.order_by(DiscountException.created_at.desc()).offset(skip).limit(limit).all()
    items = [DiscountExceptionResponse.model_validate(r) for r in rows]
    return PaginatedDiscountExceptionResponse(items=items, total=total, skip=skip, limit=limit)


# ---------------------------------------------------------------------------
# PUT /discount-exceptions/{exception_id}/decide
# ---------------------------------------------------------------------------

@router.put("/discount-exceptions/{exception_id}/decide")
def decide_discount_exception(
    exception_id: int,
    body: DiscountExceptionDecideRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    exc = db.query(DiscountException).filter(DiscountException.exception_id == exception_id).first()
    if not exc:
        raise HTTPException(status_code=404, detail="Discount exception not found")
    if exc.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Exception already decided: {exc.status}")

    manager_id = get_manager_id(current_user)
    now = datetime.utcnow()

    exc.status = body.status
    exc.decided_by = manager_id or current_user.user_id
    exc.decision_remarks = body.decision_remarks
    exc.decided_at = now
    if body.approved_discount_pct is not None:
        exc.approved_discount_pct = body.approved_discount_pct

    _log(db, "DISCOUNT_EXCEPTION", exception_id, f"EXCEPTION_{body.status}", current_user,
         note=body.decision_remarks)
    db.commit()
    return {"message": f"Exception {body.status.lower()} successfully"}
