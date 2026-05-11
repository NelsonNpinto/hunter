from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ... import models
from ...core.activity_logger import _dt, _log
from ...core.database import get_db
from ...core.notification_service import NotificationService
from ...schemas import NoteReq
from .auth import get_current_user

router = APIRouter()

_MGR_ID = "MGR-001"
_MGR_NAME = "Sales Manager"


def _recipient_ids(current_user: models.User):
    ids = {current_user.user_id}
    if current_user.linked_entity_id:
        ids.add(current_user.linked_entity_id)
    return list(ids)


def _serialize_notification(notification: models.Notification):
    return {
        "notification_id": notification.notification_id,
        "type": notification.notification_type,
        "notification_type": notification.notification_type,
        "sender_id": notification.sender_id,
        "recipient_id": notification.recipient_id,
        "entity_type": notification.entity_type,
        "entity_id": notification.entity_id,
        "title": notification.title,
        "message": notification.message,
        "channel": notification.channel,
        "severity": notification.severity,
        "status": notification.status,
        "is_read": (notification.read_at is not None) or str(notification.status or "").upper() == "READ",
        "sent_at": _dt(notification.sent_at),
        "delivered_at": _dt(notification.delivered_at),
        "read_at": _dt(notification.read_at),
        "dismissed_at": _dt(notification.dismissed_at),
        "action_url": notification.action_url,
        "exception_status": notification.exception_status,
        "snoozed_until": _dt(notification.snoozed_until),
        "resolved_at": _dt(notification.resolved_at),
        "resolved_by": notification.resolved_by,
        "escalated_to": notification.escalated_to,
        "resolution_note": notification.resolution_note,
        "created_at": _dt(notification.created_at),
    }


@router.get("/activity-log")
def get_activity_log(
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    action: Optional[str] = None,
    actor_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    q = db.query(models.ActivityLog)
    if entity_type:
        q = q.filter(models.ActivityLog.entity_type == entity_type)
    if entity_id:
        q = q.filter(models.ActivityLog.entity_id == entity_id)
    if action:
        q = q.filter(models.ActivityLog.action == action)
    if actor_id:
        q = q.filter(models.ActivityLog.actor_id == actor_id)
    total = q.count()
    logs = q.order_by(models.ActivityLog.timestamp.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "items": [
            {
                "id": activity.id,
                "entity_type": activity.entity_type,
                "entity_id": activity.entity_id,
                "action": activity.action,
                "actor_id": activity.actor_id,
                "actor_name": activity.actor_name,
                "actor_role": activity.actor_role,
                "field_changed": activity.field_changed,
                "old_value": activity.old_value,
                "new_value": activity.new_value,
                "note": activity.note,
                "related_entity_type": activity.related_entity_type,
                "related_entity_id": activity.related_entity_id,
                "timestamp": _dt(activity.timestamp),
            }
            for activity in logs
        ],
    }


@router.get("/notifications")
def list_notifications(
    is_read: Optional[bool] = None,
    severity: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipient_ids = _recipient_ids(current_user)
    q = db.query(models.Notification).filter(
        models.Notification.recipient_id.in_(recipient_ids)
    )
    if is_read is True:
        q = q.filter(models.Notification.read_at.isnot(None))
    elif is_read is False:
        q = q.filter(models.Notification.read_at.is_(None))
    if severity:
        q = q.filter(models.Notification.severity == severity)
    total = q.count()
    items = (
        q.order_by(models.Notification.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return {"total": total, "items": [_serialize_notification(item) for item in items]}


@router.get("/notifications/unread-count")
def unread_notification_count(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipient_ids = _recipient_ids(current_user)
    count = db.query(models.Notification).filter(
        models.Notification.recipient_id.in_(recipient_ids),
        models.Notification.read_at.is_(None),
    ).count()
    return {"count": count}


@router.put("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipient_ids = _recipient_ids(current_user)
    notification = (
        db.query(models.Notification)
        .filter(
            models.Notification.notification_id == notification_id,
            models.Notification.recipient_id.in_(recipient_ids),
        )
        .first()
    )
    if not notification:
        raise HTTPException(404, "Notification not found")

    NotificationService.mark_as_read(db, notification_id)
    db.commit()
    db.refresh(notification)
    return {
        "message": "Notification marked as read",
        "item": _serialize_notification(notification),
    }


@router.put("/notifications/mark-all-read")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    recipient_ids = _recipient_ids(current_user)
    db.query(models.Notification).filter(
        models.Notification.recipient_id.in_(recipient_ids),
        models.Notification.read_at.is_(None),
    ).update(
        {"status": "READ", "read_at": datetime.utcnow()},
        synchronize_session=False,
    )
    db.commit()
    return {"message": "All notifications marked as read", "count": 0}


@router.get("/notes")
def get_notes(
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    note_type: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(models.ManagerNote)
    if entity_type:
        q = q.filter(models.ManagerNote.entity_type == entity_type)
    if entity_id:
        q = q.filter(models.ManagerNote.entity_id == entity_id)
    if note_type:
        q = q.filter(models.ManagerNote.note_type == note_type)
    notes = q.order_by(models.ManagerNote.created_at.desc()).all()
    return [
        {
            "id": note.id,
            "entity_type": note.entity_type,
            "entity_id": note.entity_id,
            "note_text": note.note_text,
            "note_type": note.note_type,
            "is_private": note.is_private,
            "created_by": note.created_by,
            "created_by_name": note.created_by_name,
            "created_at": _dt(note.created_at),
        }
        for note in notes
    ]


@router.post("/notes", status_code=201)
def create_note(req: NoteReq, db: Session = Depends(get_db)):
    note = models.ManagerNote(
        entity_type=req.entity_type,
        entity_id=req.entity_id,
        note_text=req.note_text,
        note_type=req.note_type,
        is_private=getattr(req, 'is_private', False),
        created_by=_MGR_ID,
        created_by_name=_MGR_NAME,
    )
    db.add(note)
    _log(
        db,
        req.entity_type,
        req.entity_id,
        "NOTE_ADDED",
        note=req.note_text[:100],
        related_entity_type="MANAGER_NOTE",
    )
    db.commit()
    db.refresh(note)
    return {"message": "Note added", "id": note.id}


@router.delete("/notes/{note_id}", status_code=200)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(models.ManagerNote).filter(models.ManagerNote.id == note_id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    db.delete(note)
    db.commit()
    return {"message": "Note deleted"}
