from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from datetime import datetime
import uuid
from pydantic import BaseModel
from app.huter_app.core.database import get_db
from app.huter_app.core.security import create_access_token, hash_password, verify_password
from app.huter_app.core.config import settings
from app.huter_app.models.users import Hunter, Manager, User
from app.huter_app.schemas.auth_schema import LoginRequest, TokenResponse
from app.huter_app.schemas.user_schemas import UserCreate, UserResponse, UserUpdate, PasswordChange
from app.huter_app.schemas.role_schemas import (
    HunterResponse,
    ManagerResponse,
)


class UserProfileResponse(BaseModel):
    user: UserResponse
    manager: ManagerResponse | None = None
    hunter: HunterResponse | None = None
    
    model_config = {"from_attributes": True}


router = APIRouter()
security = HTTPBearer()


def _normalize_role_value(value: str | None) -> str:
    if not value:
        return ""
    return value.strip().lower()


@router.post("/register", response_model=UserResponse)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    normalized_role = _normalize_role_value(payload.user_role)
    
    if "manager" in normalized_role:
        manager_id = str(uuid.uuid4())
        manager = Manager(
            manager_id=manager_id,
            manager_name=payload.full_name,
            region=None,
            approval_limit=None,
            discount_cap_pct=None,
            phone=payload.phone,
            email=payload.email,
            status=payload.status,
        )
        db.add(manager)

        linked_entity_id = manager.manager_id

    if "hunter" in normalized_role:
        hunter = Hunter(
            hunter_id=str(uuid.uuid4()),
            name=payload.full_name,
            manager_id=manager_id,
            region=None,
            specialization=None,
            capacity=None,
            cur_leads=None,
            load_pct=None,
            phone=payload.phone,
            email=payload.email,
            join_date=None,
            status=payload.status,
        )
        db.add(hunter)

        linked_entity_id = hunter.hunter_id

    user = User(
        user_id=str(uuid.uuid4()),
        username=payload.username,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        user_type=payload.user_type,
        user_role=payload.user_role,
        linked_entity_id=linked_entity_id,
        can_create_order=payload.can_create_order,
        can_approve_order=payload.can_approve_order,
        can_create_lead=payload.can_create_lead,
        can_assign=payload.can_assign,
        status=payload.status,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post("/login", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    access_token = create_access_token(str(user.user_id), user.linked_entity_id, user.user_type, user.user_role)
    return TokenResponse(access_token=access_token, token_type="bearer")


@router.get("/me", response_model=UserResponse)
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    return user


@router.get("/me/profile", response_model=UserProfileResponse)
def get_current_user_profile(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """Get current user with their role-specific profile"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Create response with user and role-specific profile
    response_data = {"user": user}

    normalized_role = _normalize_role_value(user.user_role) or _normalize_role_value(user.user_type)
    if "manager" in normalized_role and user.linked_entity_id:
        profile = db.query(Manager).filter(Manager.manager_id == user.linked_entity_id).first()
        response_data["manager"] = profile
        response_data["hunter"] = None
    elif "hunter" in normalized_role and user.linked_entity_id:
        profile = db.query(Hunter).filter(Hunter.hunter_id == user.linked_entity_id).first()
        response_data["hunter"] = profile
        response_data["manager"] = None
    
    return response_data


@router.put("/me/profile", response_model=UserResponse)
def update_profile(
    profile_update: UserUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """Update current user profile"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Update user fields if provided
    if profile_update.username is not None:
        user.username = profile_update.username
    if profile_update.full_name is not None:
        user.full_name = profile_update.full_name
    if profile_update.email is not None:
        # Check if email is already taken by another user
        existing_user = db.query(User).filter(User.email == profile_update.email, User.user_id != user_id).first()
        if existing_user:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already taken")
        user.email = profile_update.email

    if profile_update.phone is not None:
        user.phone = profile_update.phone
    if profile_update.user_type is not None:
        user.user_type = profile_update.user_type
    if profile_update.user_role is not None:
        user.user_role = profile_update.user_role
    if profile_update.linked_entity_id is not None:
        user.linked_entity_id = profile_update.linked_entity_id
    if profile_update.can_create_order is not None:
        user.can_create_order = profile_update.can_create_order
    if profile_update.can_approve_order is not None:
        user.can_approve_order = profile_update.can_approve_order
    if profile_update.can_create_lead is not None:
        user.can_create_lead = profile_update.can_create_lead
    if profile_update.can_assign is not None:
        user.can_assign = profile_update.can_assign
    if profile_update.status is not None:
        user.status = profile_update.status
    
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    
    return user


@router.put("/me/password")
def change_password(
    password_data: PasswordChange,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """Change current user password"""
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    
    # Verify current password
    if not verify_password(password_data.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    
    # Update password
    user.password_hash = hash_password(password_data.new_password)
    user.updated_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Password changed successfully"}
