"""
Centralized ID generation helpers for all domain entities.

Pattern: prefix + zero-padded 4-digit sequential number
  e.g. MGR-0001, HTR-0042, SO-0108

All functions query the highest existing ID and return the next one.
Race-condition-safe enough for a single-process demo server; for production
use a DB sequence or UUID instead.
"""

from sqlalchemy.orm import Session


def _next_id(db: Session, model, id_attr: str, prefix: str, width: int = 4) -> str:
    col = getattr(model, id_attr)
    last = db.query(col).order_by(col.desc()).first()
    if last and last[0] and str(last[0]).startswith(prefix):
        try:
            num = int(str(last[0]).replace(prefix, "")) + 1
        except ValueError:
            num = 1
    else:
        num = 1
    return f"{prefix}{num:0{width}d}"


def generate_manager_id(db: Session) -> str:
    from app.stakc_loic_manager.models.manager import Manager
    return _next_id(db, Manager, "manager_id", "MGR-")


def generate_hunter_id(db: Session) -> str:
    from app.stakc_loic_manager.models.hunter import Hunter
    return _next_id(db, Hunter, "hunter_id", "HTR-")


def generate_party_id(db: Session) -> str:
    from app.stakc_loic_manager.models.party import PartyMaster
    return _next_id(db, PartyMaster, "party_id", "PTY-")


def generate_assignment_id(db: Session) -> str:
    from app.stakc_loic_manager.models.assignment import PartyAssignment
    return _next_id(db, PartyAssignment, "assignment_id", "ASG-")


def generate_so_id(db: Session) -> str:
    from app.stakc_loic_manager.models.sales_order import SalesOrder
    return _next_id(db, SalesOrder, "so_id", "SO-")


def generate_visit_id(db: Session) -> str:
    from app.stakc_loic_manager.models.visit import VisitLog
    return _next_id(db, VisitLog, "visit_id", "VIS-")


def generate_territory_id(db: Session) -> str:
    from app.stakc_loic_manager.models.territory import Territory
    return _next_id(db, Territory, "territory_id", "TER-")


def generate_customer_id(db: Session) -> str:
    from app.stakc_loic_manager.models.customer import CustomerMaster
    return _next_id(db, CustomerMaster, "customer_id", "CST-")
