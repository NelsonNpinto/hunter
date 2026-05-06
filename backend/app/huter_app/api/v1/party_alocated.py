from fastapi import APIRouter, Depends, HTTPException, Header
import jwt
from sqlalchemy import MetaData, Table, select,update
from sqlalchemy.orm import Session
from app.huter_app.core.database import get_db
from app.huter_app.core.config import settings
from app.huter_app.models.users import User
from app.huter_app.schemas.party_master import PartyMasterUpdate
from app.huter_app.core.security import create_access_token
from app.huter_app.api.v1.auth import get_current_user

from jose import JWTError, jwt
router = APIRouter()




@router.get("/allocated_parties/")
def get_allocated_parties_by_hunter_id(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    hunter_id = current_user.linked_entity_id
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




@router.put("/allocated_parties/{party_id}")
def update_party_detail(
    party_id: str,
    party_data: PartyMasterUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        hunter_id = current_user.linked_entity_id

        metadata = MetaData()

        party_assignment = Table(
            "party_assignment",
            metadata,
            autoload_with=db.get_bind()
        )

        party_master = Table(
            "party_master",
            metadata,
            autoload_with=db.get_bind()
        )

        # Check party is allocated to this hunter/user
        check_query = (
            select(party_assignment.c.partyId)
            .where(
                party_assignment.c.partyId == party_id,
                party_assignment.c.hunterId == hunter_id
            )
        )

        assigned_party = db.execute(check_query).first()

        if not assigned_party:
            raise HTTPException(
                status_code=404,
                detail="Party not found or not allocated to this user"
            )

        update_data = party_data.model_dump(exclude_none=True)

        if not update_data:
            raise HTTPException(
                status_code=400,
                detail="No data provided for update"
            )

        update_query = (
            update(party_master)
            .where(party_master.c.partyId == party_id)
            .values(**update_data)
        )

        db.execute(update_query)
        db.commit()

        return {
            "message": "Party updated successfully",
            "partyId": party_id,
            "updated_data": update_data
        }

    except HTTPException:
        raise

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


