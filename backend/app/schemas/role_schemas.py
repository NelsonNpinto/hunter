from pydantic import BaseModel
from datetime import datetime
import uuid
from pydantic import BaseModel, EmailStr
from app.models.users import UserRole
from app.schemas.user_schemas import UserResponse, UserCreate




# SuperAdmin schemas
class SuperAdminCreate(BaseModel):
    pass  # No additional fields required

class SuperAdminResponse(BaseModel):
    id: uuid.UUID
    user: UserResponse

    model_config = {"from_attributes": True}


# Admin schemas
class AdminCreate(BaseModel):
    pass


class AdminResponse(BaseModel):
    id: uuid.UUID
    created_by_id: uuid.UUID
    user: UserResponse

    model_config = {"from_attributes": True}


# Manager schemas
class ManagerCreate(BaseModel):
    created_by_id: uuid.UUID


class ManagerResponse(BaseModel):
    id: uuid.UUID
    created_by_id: uuid.UUID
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
