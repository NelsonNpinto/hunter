from datetime import datetime
from enum import Enum

from pydantic import BaseModel, EmailStr, field_validator


class UserRole(str, Enum):
    HUNTER = "hunter"
    MANAGER = "manager"

class UserCreate(BaseModel):
    username: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    password: str
    user_role: UserRole
    user_type: str | None = None
    linked_entity_id: str | None = None
    can_create_order: bool = False
    can_approve_order: bool = False
    can_create_lead: bool = False
    can_assign: bool = False
    status: str | None = None


class UserResponse(BaseModel):
    user_id: str
    username: str | None = None
    full_name: str | None = None
    email: EmailStr
    phone: str | None = None
    user_role: UserRole | None = None
    user_type: str | None = None
    linked_entity_id: str | None = None
    can_create_order: bool | None = None
    can_approve_order: bool | None = None
    can_create_lead: bool | None = None
    can_assign: bool | None = None
    status: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    @field_validator("user_role", mode="before")
    @classmethod
    def normalize_user_role(cls, value):
        if value is None:
            return value
        return str(value).strip().lower()

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, value):
        if value is None:
            return value
        if isinstance(value, bool):
            return "ACTIVE" if value else "INACTIVE"
        return str(value)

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
    status: str | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str
