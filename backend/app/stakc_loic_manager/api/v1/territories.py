from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from datetime import datetime, timedelta
from pydantic import BaseModel

from ...core.activity_logger import _dt, _log, _serialize_party
from ...core.city_geocoding import get_city_coords_safe
from ...core.database import get_db
from ... import models
from .auth import get_current_user

router = APIRouter()

class QuickAssignRequest(BaseModel):
    party_id: str
    hunter_id: str | None


class UpdateTerritoryRequest(BaseModel):
    name: str | None = None
    primary_hunter: str | None = None
    secondary_hunter: str | None = None
    status: str | None = None




@router.get("/cities")
def get_territory_cities(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Return distinct cities for the logged-in manager's region (for autocomplete)."""
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    territories = db.query(models.Territory).filter(models.Territory.region == manager.region).all()
    cities = sorted(list(set(t.city for t in territories if t.city)))
    return {"region": manager.region, "cities": cities}
@router.get("")
def list_territories(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")
    
    territories = db.query(models.Territory).filter(models.Territory.region == manager.region).all()
    hunters = {h.hunter_id: h for h in db.query(models.Hunter).filter(models.Hunter.region == manager.region).all()}
    result = []

    for t in territories:
      lead_count = db.query(models.PartyMaster).filter(
          models.PartyMaster.party_type == "LEAD",
          models.PartyMaster.territory_id == t.territory_id
      ).count()
      store_count = db.query(models.PartyMaster).filter(
          models.PartyMaster.party_type == "CUSTOMER",
          models.PartyMaster.territory_id == t.territory_id
      ).count()
      result.append({
          "territory_id": t.territory_id,
          "name": t.name,
          "territory_name": t.name,
          "city": t.city,
          "region": t.region,
          "manager_id": t.manager_id,
          "status": t.status,
          "primary_hunter": t.primary_hunter,
          "primary_hunter_name": hunters.get(t.primary_hunter).name if t.primary_hunter in hunters else None,
          "secondary_hunter": t.secondary_hunter,
          "secondary_hunter_name": hunters.get(t.secondary_hunter).name if t.secondary_hunter in hunters else None,
          "total_stores": t.total_stores if t.total_stores is not None else store_count,
          "lead_count": lead_count,
          "store_count": store_count,
          "created_at": _dt(t.created_at),
          "updated_at": _dt(t.updated_at),
      })

    return result


@router.get("/map-data")
def get_map_data(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """
    Returns all data needed for the territory map view.
    Strategy: use exact lat/lng when stored, else geocode from city.
    Only parties with no city at all go to missing_coords.
    """
    manager = db.query(models.Manager).filter(models.Manager.manager_id == current_user.linked_entity_id).first()
    if not manager:
        raise HTTPException(404, "Manager not found")

    # Fetch territories for manager's region
    territories_db = db.query(models.Territory).filter(models.Territory.region == manager.region).all()
    territory_map = {t.territory_id: t for t in territories_db}
    valid_territory_ids = list(territory_map.keys())

    # Fetch ALL customers (CUSTOMER = jewellery stores/shops) in manager's territories
    all_customers = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "CUSTOMER",
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).all()

    # Fetch ALL leads in manager's territories
    all_leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.territory_id.in_(valid_territory_ids)
    ).all()

    # Fetch all hunters in manager's region
    hunters_db = db.query(models.Hunter).filter(models.Hunter.region == manager.region).all()
    hunter_map = {h.hunter_id: h for h in hunters_db}

    # Calculate visit stats (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    visit_counts = {}
    visit_logs = db.query(
        models.ActivityLog.entity_id,
        func.count(models.ActivityLog.log_id).label('count')
    ).filter(
        models.ActivityLog.entity_type == "PARTY",
        models.ActivityLog.action.in_(["ASSIGNED", "REASSIGNED", "STAGE_CHANGED", "NOTE_ADDED"]),
        models.ActivityLog.timestamp >= week_ago
    ).group_by(models.ActivityLog.entity_id).all()

    for entity_id, count in visit_logs:
        visit_counts[entity_id] = count

    # Helper: get coordinates for a party (exact if available, else geocode from city)
    def get_party_coords(party):
        if party.lat and party.lng:
            return float(party.lat), float(party.lng), False  # exact
        if party.city:
            lat, lng = get_city_coords_safe(party.city)
            return lat, lng, True  # approximate (city-level)
        return None, None, False  # no location at all

    # Helper: store pin color
    def get_store_color(store):
        if not store.assigned_hunter_id:
            return "grey"
        if store.stage == "CONVERTED":
            return "green"
        if store.last_activity_at:
            days_ago = (datetime.utcnow() - store.last_activity_at).days
            if days_ago <= 7:
                return "green"
            elif days_ago <= 30:
                return "amber"
            else:
                return "red"
        if store.stage in ["QUALIFIED", "NEGOTIATION"]:
            return "amber"
        if store.stage in ["NEW", "LOST"]:
            return "red"
        return "amber"

    # Helper: lead pin color
    def get_lead_color(lead):
        if lead.stage == "CONVERTED":
            return "green"
        if lead.stage in ["NEGOTIATION", "QUALIFIED"]:
            return "amber"
        if not lead.assigned_hunter_id:
            return "grey"
        return "red"

    # Serialize customers (called "stores" in the UI — these are jewellery shops)
    stores_data = []
    missing_data = []

    for s in all_customers:
        lat, lng, geocoded = get_party_coords(s)
        if lat is None:
            # No city at all — goes to missing coords panel
            missing_data.append({
                "party_id": s.party_id,
                "party_name": s.party_name,
                "party_type": "CUSTOMER",
                "city": s.city,
            })
            continue

        hunter = hunter_map.get(s.assigned_hunter_id)
        territory = territory_map.get(s.territory_id)
        stores_data.append({
            "party_id": s.party_id,
            "party_name": s.party_name,
            "lat": lat,
            "lng": lng,
            "geocoded": geocoded,  # True = approximate city-level pin
            "city": s.city,
            "area": s.area,
            "territory_id": s.territory_id,
            "territory_name": territory.name if territory else None,
            "region": territory.region if territory else None,
            "assigned_hunter_id": s.assigned_hunter_id,
            "hunter_name": hunter.name if hunter else None,
            "stage": s.stage,
            "status": s.status,
            "last_activity_at": _dt(s.last_activity_at),
            "visits_this_week": visit_counts.get(s.party_id, 0),
            "color": get_store_color(s),
        })

    # Serialize leads
    leads_data = []
    for l in all_leads:
        lat, lng, geocoded = get_party_coords(l)
        if lat is None:
            missing_data.append({
                "party_id": l.party_id,
                "party_name": l.party_name,
                "party_type": "LEAD",
                "city": l.city,
            })
            continue

        hunter = hunter_map.get(l.assigned_hunter_id)
        territory = territory_map.get(l.territory_id)
        leads_data.append({
            "party_id": l.party_id,
            "party_name": l.party_name,
            "lat": lat,
            "lng": lng,
            "geocoded": geocoded,
            "city": l.city,
            "area": l.area,
            "stage": (l.stage or "").upper(),
            "priority": (l.priority or "").upper() if l.priority else None,
            "interest_category": l.interest_category,
            "territory_id": l.territory_id,
            "territory_name": territory.name if territory else None,
            "region": territory.region if territory else None,
            "assigned_hunter_id": l.assigned_hunter_id,
            "hunter_name": hunter.name if hunter else None,
            "last_activity_at": _dt(l.last_activity_at),
            "visits_this_week": visit_counts.get(l.party_id, 0),
            "color": get_lead_color(l),
        })

    # Serialize hunters with city-based coordinates
    hunters_data = []
    for h in hunters_db:
        lat, lng = get_city_coords_safe(h.primary_city)
        hunters_data.append({
            "hunter_id": h.hunter_id,
            "name": h.name,
            "primary_city": h.primary_city,
            "region": h.region,
            "lat": lat,
            "lng": lng,
            "status": h.status,
            "availability_status": h.availability_status,
        })

    # Territory boundaries:
    # Use bounding box of customer pins in that territory.
    # If no customers mapped yet, fall back to territory city geocoding.
    territories_data = []
    for t in territories_db:
        t_stores = [s for s in stores_data if s["territory_id"] == t.territory_id]

        if t_stores:
            lats = [s["lat"] for s in t_stores]
            lngs = [s["lng"] for s in t_stores]
            # If all stores are on the same geocoded city point, add padding
            lat_spread = max(lats) - min(lats)
            lng_spread = max(lngs) - min(lngs)
            if lat_spread < 0.05 and lng_spread < 0.05:
                # All same city — add ±0.25 degree box (~25km)
                c_lat = sum(lats) / len(lats)
                c_lng = sum(lngs) / len(lngs)
                pad = 0.25
                boundary = [
                    [c_lat - pad, c_lng - pad],
                    [c_lat - pad, c_lng + pad],
                    [c_lat + pad, c_lng + pad],
                    [c_lat + pad, c_lng - pad],
                ]
            else:
                pad = 0.1
                boundary = [
                    [min(lats) - pad, min(lngs) - pad],
                    [min(lats) - pad, max(lngs) + pad],
                    [max(lats) + pad, max(lngs) + pad],
                    [max(lats) + pad, min(lngs) - pad],
                ]
        elif t.city:
            # No customers — use territory's own city
            t_lat, t_lng = get_city_coords_safe(t.city)
            if t_lat:
                pad = 0.2
                boundary = [
                    [t_lat - pad, t_lng - pad],
                    [t_lat - pad, t_lng + pad],
                    [t_lat + pad, t_lng + pad],
                    [t_lat + pad, t_lng - pad],
                ]
            else:
                boundary = None
        else:
            boundary = None

        unassigned_count = sum(1 for s in t_stores if not s["assigned_hunter_id"])
        visits_count = sum(s["visits_this_week"] for s in t_stores)

        territories_data.append({
            "territory_id": t.territory_id,
            "name": t.name,
            "territory_name": t.name,
            "city": t.city,
            "region": t.region,
            "manager_id": t.manager_id,
            "primary_hunter": t.primary_hunter,
            "primary_hunter_name": hunter_map[t.primary_hunter].name if t.primary_hunter in hunter_map else None,
            "secondary_hunter": t.secondary_hunter,
            "secondary_hunter_name": hunter_map[t.secondary_hunter].name if t.secondary_hunter in hunter_map else None,
            "status": t.status,
            "boundary": boundary,
            "total_stores": t.total_stores if t.total_stores is not None else len(t_stores),
            "store_count": len(t_stores),
            "unassigned": unassigned_count,
            "visits_this_week": visits_count,
            "created_at": _dt(t.created_at),
            "updated_at": _dt(t.updated_at),
        })

    # Filter values
    regions = sorted(list(set(t.region for t in territories_db if t.region)))
    cities = sorted(list(set(
        [s["city"] for s in stores_data if s.get("city")] +
        [l["city"] for l in leads_data if l.get("city")]
    )))

    return {
        "stores": stores_data,
        "leads": leads_data,
        "hunters": hunters_data,
        "territories": territories_data,
        "missing_coords": missing_data,
        "filters": {
            "regions": regions,
            "cities": cities,
            "hunters": [{"hunter_id": h["hunter_id"], "name": h["name"]} for h in hunters_data],
        },
    }


@router.get("/{territory_id}")
def get_territory(territory_id: str, db: Session = Depends(get_db)):
    t = db.query(models.Territory).filter(models.Territory.territory_id == territory_id).first()
    if not t:
        raise HTTPException(404, "Territory not found")

    hunter_map = {h.hunter_id: h for h in db.query(models.Hunter).all()}
    assignments = db.query(models.PartyAssignment).filter(
        models.PartyAssignment.territory_id == territory_id
    ).order_by(models.PartyAssignment.assigned_from.desc()).all()
    leads = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "LEAD",
        models.PartyMaster.territory_id == territory_id
    ).order_by(models.PartyMaster.created_at.desc()).all()
    stores = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_type == "CUSTOMER",
        models.PartyMaster.territory_id == territory_id
    ).order_by(models.PartyMaster.party_name.asc()).all()

    assigned_hunters = []
    active_exclusive = 0
    for a in assignments:
        hunter = hunter_map.get(a.hunter_id)
        assignment_mode = (a.role_type or "EXCLUSIVE").upper()
        is_active = (a.is_current == 'YES') and a.assigned_to is None
        if is_active and assignment_mode == "EXCLUSIVE":
            active_exclusive += 1
        assigned_hunters.append({
            "assignment_id": a.assignment_id,
            "hunter_id": a.hunter_id,
            "hunter_name": hunter.name if hunter else None,
            "assignment_mode": assignment_mode,
            "effective_from": _dt(a.assigned_from),
            "effective_to": _dt(a.assigned_to),
            "reason": a.reason,
            "is_active": is_active,
        })

    primary_hunter = hunter_map.get(t.primary_hunter)
    secondary_hunter = hunter_map.get(t.secondary_hunter)
    return {
        "territory_id": t.territory_id,
        "name": t.name,
        "territory_name": t.name,
        "city": t.city,
        "region": t.region,
        "manager_id": t.manager_id,
        "status": t.status,
        "primary_hunter": t.primary_hunter,
        "primary_hunter_name": primary_hunter.name if primary_hunter else None,
        "secondary_hunter": t.secondary_hunter,
        "secondary_hunter_name": secondary_hunter.name if secondary_hunter else None,
        "total_stores": t.total_stores if t.total_stores is not None else len(stores),
        "created_at": _dt(t.created_at),
        "updated_at": _dt(t.updated_at),
        "has_conflict": active_exclusive > 1,
        "assigned_hunters": assigned_hunters,
        "leads": [
            _serialize_party(
                lead,
                hunter_map[lead.assigned_hunter_id].name if lead.assigned_hunter_id in hunter_map else None,
                t.name,
            )
            for lead in leads
        ],
        "stores": [
            {
                "party_id": s.party_id,
                "party_name": s.party_name,
                "city": s.city,
                "area": s.area,
                "contact_person": s.contact_person,
                "phone": s.phone,
                "status": s.status,
            }
            for s in stores
        ],
        "lead_count": len(leads),
        "store_count": len(stores),
    }



@router.put("/{territory_id}")
def update_territory(
    territory_id: str,
    req: UpdateTerritoryRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    t = db.query(models.Territory).filter(models.Territory.territory_id == territory_id).first()
    if not t:
        raise HTTPException(404, "Territory not found")

    if req.name is not None:
        t.name = req.name.strip()
    if req.primary_hunter is not None:
        t.primary_hunter = req.primary_hunter or None
    if req.secondary_hunter is not None:
        t.secondary_hunter = req.secondary_hunter or None
    if req.status is not None:
        t.status = req.status

    t.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(t)

    hunter_map = {h.hunter_id: h for h in db.query(models.Hunter).all()}
    return {
        "territory_id": t.territory_id,
        "name": t.name,
        "city": t.city,
        "region": t.region,
        "status": t.status,
        "primary_hunter": t.primary_hunter,
        "primary_hunter_name": hunter_map[t.primary_hunter].name if t.primary_hunter in hunter_map else None,
        "secondary_hunter": t.secondary_hunter,
        "secondary_hunter_name": hunter_map[t.secondary_hunter].name if t.secondary_hunter in hunter_map else None,
        "updated_at": _dt(t.updated_at),
    }


@router.post("/quick-assign")
def quick_assign_hunter(req: QuickAssignRequest, db: Session = Depends(get_db)):
    """
    Quick-assign or unassign a hunter to a customer from the map.
    """
    party = db.query(models.PartyMaster).filter(
        models.PartyMaster.party_id == req.party_id,
    ).first()
    if not party:
        raise HTTPException(404, "Party not found")

    old_hunter_id = party.assigned_hunter_id
    party.assigned_hunter_id = req.hunter_id
    party.updated_at = datetime.utcnow()

    # Log activity
    old_hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == old_hunter_id).first() if old_hunter_id else None
    new_hunter = db.query(models.Hunter).filter(models.Hunter.hunter_id == req.hunter_id).first() if req.hunter_id else None
    
    action = "REASSIGNED" if old_hunter_id else "ASSIGNED"
    note = f"Hunter changed from {old_hunter.name if old_hunter else 'None'} to {new_hunter.name if new_hunter else 'Unassigned'}"
    
    _log(
        db=db,
        entity_type="PARTY",
        entity_id=req.party_id,
        action=action,
        actor_id="MGR001",
        actor_name="System",
        role="MANAGER",
        old_val=old_hunter.name if old_hunter else None,
        new_val=new_hunter.name if new_hunter else None,
        note=note,
    )

    db.commit()
    return {"message": "Hunter assigned successfully", "party_id": req.party_id, "hunter_id": req.hunter_id}
