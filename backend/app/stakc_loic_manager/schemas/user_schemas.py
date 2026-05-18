from datetime import datetime

from pydantic import BaseModel, EmailStr, field_validator


class UserCreate(BaseModel):
    username: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    password: str
    user_role: str
    linked_entity_id: str | None = None
    status: bool | None = None


class UserResponse(BaseModel):
    user_id: str
    username: str | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    user_role: str | None = None
    linked_entity_id: str | None = None
    status: bool | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    @field_validator("user_role", mode="before")
    @classmethod
    def normalize_user_role(cls, value):
        if value is None:
            return value
        return str(value).strip().lower()

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    username: str | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    user_role: str | None = None
    linked_entity_id: str | None = None
    status: bool | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str
