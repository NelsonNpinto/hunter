from fastapi import APIRouter, Depends
from sqlalchemy import MetaData, Table, select
from sqlalchemy.orm import Session
from app.huter_app.core.database import get_db

router = APIRouter()


@router.get("/allocated_parties/{hunter_id}")
def get_allocated_parties_by_hunter_id(hunter_id: str, db: Session = Depends(get_db)):
    party_assignment = Table("party_assignment", MetaData(), autoload_with=db.get_bind())
    party_master = Table("party_master", MetaData(), autoload_with=db.get_bind())

    party_ids = (
        db.execute(
            select(party_assignment.c.party_id)
            .where(party_assignment.c.hunter_id == hunter_id)
            .where(party_assignment.c.is_current.is_(True))
        )
        .scalars()
        .all()
    )

    if not party_ids:
        return []

    result = (
        db.execute(select(party_master).where(party_master.c.party_id.in_(party_ids)))
        .mappings()
        .all()
    )
    return [dict(row) for row in result]



