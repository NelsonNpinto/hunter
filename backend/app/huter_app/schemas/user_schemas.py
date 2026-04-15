from datetime import datetime

from pydantic import BaseModel, EmailStr
from enum import Enum


class UserRole(str, Enum):
    HUNTER = "HUNTER"
    MANAGER = "MANAGER"

    
class UserCreate(BaseModel):
    username: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    password: str
    user_type: str | None = None
    user_role: UserRole
    linked_entity_id: str | None = None
    can_create_order: bool = False
    can_approve_order: bool = False
    can_create_lead: bool = False
    can_assign: bool = False
    status: bool | None = True


class UserResponse(BaseModel):
    user_id: str
    username: str | None = None
    full_name: str | None = None
    email: EmailStr
    phone: str | None = None
    user_role: UserRole
    user_type: str | None = None
    linked_entity_id: str | None = None
    can_create_order: bool | None = None
    can_approve_order: bool | None = None
    can_create_lead: bool | None = None
    can_assign: bool | None = None
    status: bool | None = True
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    username: str | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    user_role: UserRole | None = None
    user_type: str | None = None
    linked_entity_id: str | None = None
    can_create_order: bool | None = None
    can_approve_order: bool | None = None
    can_create_lead: bool | None = None
    can_assign: bool | None = None
    status: bool | None = True


class PasswordChange(BaseModel):
    current_password: str
    new_password: str


