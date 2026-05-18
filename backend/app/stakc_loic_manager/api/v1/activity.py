"""
Activity log endpoints.

Routes (prefix /api/v1/manager/activity-log):
  GET  /                          — system-wide activity log with filters
  GET  /{entity_type}/{entity_id} — activity for a specific entity
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.audit import ActivityLog
from app.stakc_loic_manager.schemas.activity_schemas import (
    ActivityLogResponse,
    PaginatedActivityResponse,
)

router = APIRouter()


def _row_to_response(a: ActivityLog) -> ActivityLogResponse:
    return ActivityLogResponse(
        log_id=a.log_id,
        id=a.log_id,
        activity_id=a.log_id,
        entity_type=a.entity_type,
        entity_id=a.entity_id,
        action=a.action,
        actor_id=a.actor_id,
        actor_role=a.actor_role,
        actor_name=a.actor_name,
        old_value=a.old_value,
        new_value=a.new_value,
        field_changed=a.field_changed,
        note=a.note,
        related_entity_type=a.related_entity_type,
        related_entity_id=a.related_entity_id,
        timestamp=a.timestamp,
    )


# ---------------------------------------------------------------------------
# GET /  — system-wide activity log
# ---------------------------------------------------------------------------

@router.get("", response_model=PaginatedActivityResponse, include_in_schema=False)
@router.get("/", response_model=PaginatedActivityResponse)
def list_activity_log(
    entity_type: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    actor_id: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """System-wide activity log — filter by entity_type, action, or actor."""
    q = db.query(ActivityLog)

    if entity_type:
        q = q.filter(ActivityLog.entity_type == entity_type)
    if action:
        q = q.filter(ActivityLog.action == action)
    if actor_id:
        q = q.filter(ActivityLog.actor_id == actor_id)

    total = q.count()
    rows = (
        q.order_by(ActivityLog.timestamp.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    return PaginatedActivityResponse(
        items=[_row_to_response(r) for r in rows],
        total=total,
        skip=skip,
        limit=limit,
    )


# ---------------------------------------------------------------------------
# GET /{entity_type}/{entity_id}  — entity-scoped activity log
# ---------------------------------------------------------------------------

@router.get("/{entity_type}/{entity_id}", response_model=PaginatedActivityResponse)
def get_entity_activity(
    entity_type: str,
    entity_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """All activity for a specific entity — also includes events where this entity
    is the related_entity (e.g. hunter actions logged on party events)."""
    q = db.query(ActivityLog).filter(
        or_(
            (ActivityLog.entity_type == entity_type) & (ActivityLog.entity_id == entity_id),
            (ActivityLog.related_entity_type == entity_type) & (ActivityLog.related_entity_id == entity_id),
        )
    )
    total = q.count()
    rows = (
        q.order_by(ActivityLog.timestamp.desc())
         .offset(skip)
         .limit(limit)
         .all()
    )
    return PaginatedActivityResponse(
        items=[_row_to_response(r) for r in rows],
        total=total,
        skip=skip,
        limit=limit,
    )
