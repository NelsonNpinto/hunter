from pydantic import BaseModel
from datetime import datetime
import uuid
from pydantic import BaseModel, EmailStr
from app.models.users import UserRole
from app.schemas.user_schemas import UserResponse, UserCreate





# Manager schemas
class ManagerCreate(BaseModel):
    pass


class ManagerResponse(BaseModel):
    id: uuid.UUID
    user: UserResponse

    model_config = {"from_attributes": True}


# SalesMan schemas
class SalesManCreate(BaseModel):
    manager_id: uuid.UUID


class SalesManResponse(BaseModel):
    id: uuid.UUID
    manager_id: uuid.UUID
    user: UserResponse

    model_config = {"from_attributes": True}


# Assignment schemas
class AssignmentCreate(BaseModel):
    salesman_id: uuid.UUID
    customer_id: str


class AssignmentResponse(BaseModel):
    id: uuid.UUID
    salesman_id: uuid.UUID
    customer_id: str
    created_at: datetime

    model_config = {"from_attributes": True}
