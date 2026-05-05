from sqlalchemy.orm import Session

from .. import models

_DEFAULT_ACTOR_ID   = "MGR-001"
_DEFAULT_ACTOR_NAME = "Sales Manager"
_DEFAULT_ACTOR_ROLE = "SALES_MANAGER"


def _dt(v):
    return v.isoformat() if v else None


def _dec(v):
    return float(v) if v is not None else None


def _log(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    actor_id: str = _DEFAULT_ACTOR_ID,
    actor_name: str = _DEFAULT_ACTOR_NAME,
    role: str = _DEFAULT_ACTOR_ROLE,
    old_val=None,
    new_val=None,
    field_changed: str = None,
    note: str = None,
    related_entity_type: str = None,
    related_entity_id: str = None,
):
    db.add(models.ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor_id,
        actor_name=actor_name,
        actor_role=role,
        old_value=str(old_val) if old_val is not None else None,
        new_value=str(new_val) if new_val is not None else None,
        field_changed=field_changed,
        note=note,
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
    ))


def log_activity(
    db: Session,
    entity_type: str,
    entity_id: str,
    action: str,
    actor_id: str = _DEFAULT_ACTOR_ID,
    actor_role: str = _DEFAULT_ACTOR_ROLE,
    actor_name: str = _DEFAULT_ACTOR_NAME,
    old_value=None,
    new_value=None,
    field_changed: str = None,
    note: str = None,
    related_entity_type: str = None,
    related_entity_id: str = None,
):
    _log(
        db=db,
        entity_type=entity_type,
        entity_id=str(entity_id),
        action=action,
        actor_id=actor_id,
        actor_name=actor_name,
        role=actor_role,
        old_val=old_value,
        new_val=new_value,
        field_changed=field_changed,
        note=note,
        related_entity_type=related_entity_type,
        related_entity_id=related_entity_id,
    )


def _serialize_party(party, hunter_name=None, territory_name=None):
    """Serialize a PartyMaster row (used for both leads and customers)."""
    return {
        "party_id":           party.party_id,
        "lead_id":            party.party_id,
        "customer_id":        party.party_id,
        "party_code":         party.party_code,
        "party_name":         party.party_name,
        "store_name":         party.party_name,
        "party_type":         party.party_type,
        "city":               party.city,
        "area":               party.area,
        "state":              party.state,
        "contact_person":     party.contact_person,
        "phone":              party.phone,
        "email":              party.email,
        "address":            party.address,
        "source":             party.source,
        "interest_category":  party.interest_category,
        "priority":           party.priority.upper() if party.priority else None,
        "stage":              party.stage.upper() if party.stage else None,
        "assigned_hunter_id": party.assigned_hunter_id,
        "assigned_hunter_name": hunter_name,
        "territory_id":       party.territory_id,
        "territory_name":     territory_name,
        "first_activity_at":  _dt(party.first_activity_at),
        "last_activity_at":   _dt(party.last_activity_at),
        "converted_at":       _dt(party.converted_at),
        "lost_reason":        party.lost_reason,
        "gst_number":         party.gst_number,
        "credit_limit":       _dec(party.credit_limit),
        "status":             party.status,
        "created_at":         _dt(party.created_at),
    }


# Backward-compat alias
_serialize_lead = _serialize_party
