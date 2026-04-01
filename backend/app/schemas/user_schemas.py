from pydantic import BaseModel
from datetime import datetime
import uuid
from pydantic import BaseModel, EmailStr
from app.models.users import UserRole


class UserCreate(BaseModel):
    first_name: str
    last_name: str
    role: UserRole
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: uuid.UUID
    first_name: str
    last_name: str
    role: UserRole
    email: EmailStr
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: EmailStr | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str


