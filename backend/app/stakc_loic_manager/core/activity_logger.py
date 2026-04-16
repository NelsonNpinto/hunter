"""
Reusable activity logging helper.

Usage in any router:
    from app.stakc_loic_manager.core.activity_logger import log_activity
    log_activity(db, entity_type="PARTY", entity_id=party_id,
                 action="ASSIGNED", actor=current_user,
                 old_value="UNASSIGNED", new_value="ASSIGNED", ...)
"""

from datetime import datetime

from sqlalchemy.orm import Session

from app.stakc_loic_manager.models.audit import ActivityLog


def log_activity(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    actor_id: str,
    actor_role: str,
    actor_name: str,
    old_value: str = None,
    new_value: str = None,
    field_changed: str = None,
    note: str = None,
    related_entity_type: str = None,
    related_entity_id: str = None,
    commit: bool = False,
) -> ActivityLog:
    """
    Insert a row into activity_log.

    Args:
        db            : SQLAlchemy Session (already open, caller controls commit).
        entity_type   : e.g. 'PARTY', 'ORDER', 'HUNTER', 'TERRITORY', 'ASSIGNMENT'.
        entity_id     : PK of the entity (e.g. 'PTY-0001', 'SO-0003').
        action        : e.g. 'ASSIGNED', 'STAGE_CHANGED', 'APPROVED', 'REJECTED'.
        actor_id      : user_id of the person performing the action.
        actor_role    : user_role of actor ('manager', 'hunter', 'admin').
        actor_name    : full_name of actor for display purposes.
        old_value     : Previous value of the changed field (optional).
        new_value     : New value of the changed field (optional).
        field_changed : Name of the field that changed (optional).
        note          : Free-text context note (optional).
        related_entity_type : Type of a secondary entity (e.g. 'HUNTER').
        related_entity_id   : ID of the secondary entity (e.g. 'HTR-0001').
        commit        : If True, commit the session immediately after inserting.
                        Defaults to False — caller handles the commit.

    Returns:
        The inserted ActivityLog ORM instance (unflushed unless commit=True).
    """
    entry = ActivityLog(
        entity_type=entity_type,
        entity_id=str(entity_id),
        action=action,
        actor_id=actor_id,
        actor_role=actor_role,
        actor_name=actor_name,
        old_value=str(old_value) if old_value is not None else None,
        new_value=str(new_value) if new_value is not None else None,
        field_changed=field_changed,
        note=note,
        related_entity_type=related_entity_type,
        related_entity_id=str(related_entity_id) if related_entity_id is not None else None,
        timestamp=datetime.utcnow(),
    )
    db.add(entry)
    if commit:
        db.commit()
    return entry
