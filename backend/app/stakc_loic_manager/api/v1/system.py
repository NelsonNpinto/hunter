from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta

from ...core.activity_logger import _dt, _log
from ...core.database import get_db
from ...schemas import NoteReq
from ... import models

router = APIRouter()

_MGR_ID   = "MGR-001"
_MGR_NAME = "Sales Manager"

# ─── ACTIVITY LOG ─────────────────────────────────────────────────────────────

@router.get("/activity-log")
def get_activity_log(
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    action: Optional[str] = None,
    actor_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    q = db.query(models.ActivityLog)
    if entity_type: q = q.filter(models.ActivityLog.entity_type == entity_type)
    if entity_id:   q = q.filter(models.ActivityLog.entity_id == entity_id)
    if action:      q = q.filter(models.ActivityLog.action == action)
    if actor_id:    q = q.filter(models.ActivityLog.actor_id == actor_id)
    total = q.count()
    logs  = q.order_by(models.ActivityLog.timestamp.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "items": [{"id": a.id, "entity_type": a.entity_type,
                   "entity_id": a.entity_id, "action": a.action,
                   "actor_id": a.actor_id, "actor_name": a.actor_name,
                   "actor_role": a.actor_role, "field_changed": a.field_changed,
                   "old_value": a.old_value, "new_value": a.new_value,
                   "note": a.note,
                   "related_entity_type": a.related_entity_type,
                   "related_entity_id": a.related_entity_id,
                   "timestamp": _dt(a.timestamp)} for a in logs]
    }

# ─── NOTIFICATIONS (derived from activity_log) ────────────────────────────────

@router.get("/notifications")
def list_notifications(
    limit: int = 20,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Recent high-signal activity events surfaced as notifications."""
    notify_actions = ["ASSIGNED", "REASSIGNED", "STAGE_CHANGED", "APPROVED", "REJECTED", "REWORK"]
    q = db.query(models.ActivityLog)\
        .filter(models.ActivityLog.action.in_(notify_actions))
    total = q.count()
    items = q.order_by(models.ActivityLog.timestamp.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "items": [{"id": a.id, "action": a.action,
                   "entity_type": a.entity_type, "entity_id": a.entity_id,
                   "actor_name": a.actor_name, "note": a.note,
                   "timestamp": _dt(a.timestamp)} for a in items]
    }

@router.get("/notifications/recent-count")
def recent_notification_count(db: Session = Depends(get_db)):
    """Count of notable events in the last 24 hours."""
    notify_actions = ["ASSIGNED", "REASSIGNED", "APPROVED", "REJECTED", "REWORK"]
    since = datetime.utcnow() - timedelta(hours=24)
    count = db.query(models.ActivityLog).filter(
        models.ActivityLog.action.in_(notify_actions),
        models.ActivityLog.timestamp >= since
    ).count()
    return {"count": count}

# ─── MANAGER NOTES ────────────────────────────────────────────────────────────

@router.get("/notes")
def get_notes(
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    note_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    q = db.query(models.ManagerNote)
    if entity_type: q = q.filter(models.ManagerNote.entity_type == entity_type)
    if entity_id:   q = q.filter(models.ManagerNote.entity_id == entity_id)
    if note_type:   q = q.filter(models.ManagerNote.note_type == note_type)
    notes = q.order_by(models.ManagerNote.created_at.desc()).all()
    return [{"id": n.id, "entity_type": n.entity_type, "entity_id": n.entity_id,
             "note_text": n.note_text, "note_type": n.note_type,
             "is_private": n.is_private, "created_by": n.created_by,
             "created_by_name": n.created_by_name,
             "created_at": _dt(n.created_at)} for n in notes]

@router.post("/notes", status_code=201)
def create_note(req: NoteReq, db: Session = Depends(get_db)):
    note = models.ManagerNote(
        entity_type=req.entity_type, entity_id=req.entity_id,
        note_text=req.note_text, note_type=req.note_type,
        is_private=req.is_private,
        created_by=_MGR_ID, created_by_name=_MGR_NAME
    )
    db.add(note)
    _log(db, req.entity_type, req.entity_id, "NOTE_ADDED",
         note=req.note_text[:100],
         related_entity_type="MANAGER_NOTE")
    db.commit()
    db.refresh(note)
    return {"message": "Note added", "id": note.id}

@router.delete("/notes/{note_id}", status_code=200)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    n = db.query(models.ManagerNote).filter(models.ManagerNote.id == note_id).first()
    if not n: raise HTTPException(404, "Note not found")
    db.delete(n)
    db.commit()
    return {"message": "Note deleted"}
