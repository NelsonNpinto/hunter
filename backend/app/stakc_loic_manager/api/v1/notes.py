"""
Manager notes endpoints.

Routes (prefix /api/v1/manager/notes):
  GET  /   — list notes for a given entity (entity_type + entity_id required as query params)
  POST /   — create a note on any entity
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.stakc_loic_manager.core.database import get_db
from app.stakc_loic_manager.core.deps import get_current_user
from app.stakc_loic_manager.core.activity_logger import log_activity
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.audit import ManagerNote
from app.stakc_loic_manager.schemas.note_schemas import NoteResponse, NoteCreateRequest

router = APIRouter()


@router.get("/", response_model=list[NoteResponse])
def list_notes(
    entity_type: str = Query(..., description="e.g. PARTY, ORDER, HUNTER"),
    entity_id: str = Query(...),
    include_private: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = (
        db.query(ManagerNote)
          .filter(
              ManagerNote.entity_type == entity_type,
              ManagerNote.entity_id == entity_id,
          )
    )
    if not include_private:
        q = q.filter(ManagerNote.is_private == False)

    notes = q.order_by(ManagerNote.created_at.desc()).all()
    return [
        NoteResponse(
            note_id=n.note_id,
            id=n.note_id,
            entity_type=n.entity_type,
            entity_id=n.entity_id,
            note_type=n.note_type,
            note_text=n.note_text,
            is_private=n.is_private,
            created_by=n.created_by,
            created_by_name=n.created_by_name,
            created_at=n.created_at,
        )
        for n in notes
    ]


@router.post("/", status_code=201, response_model=NoteResponse)
def create_note(
    body: NoteCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    now = datetime.utcnow()
    note = ManagerNote(
        entity_type=body.entity_type,
        entity_id=body.entity_id,
        note_type=body.note_type,
        note_text=body.note_text,
        is_private=body.is_private,
        created_by=current_user.user_id,
        created_by_name=current_user.full_name or current_user.username or "",
        created_at=now,
    )
    db.add(note)
    db.flush()  # get note_id before logging

    log_activity(
        db,
        entity_type=body.entity_type,
        entity_id=body.entity_id,
        action="NOTE_ADDED",
        actor_id=current_user.user_id,
        actor_role=current_user.user_role or "",
        actor_name=current_user.full_name or current_user.username or "",
        note=f"{body.note_type}: {body.note_text[:80]}" if body.note_text else None,
    )
    db.commit()
    db.refresh(note)

    return NoteResponse(
        note_id=note.note_id,
        id=note.note_id,
        entity_type=note.entity_type,
        entity_id=note.entity_id,
        note_type=note.note_type,
        note_text=note.note_text,
        is_private=note.is_private,
        created_by=note.created_by,
        created_by_name=note.created_by_name,
        created_at=note.created_at,
    )
