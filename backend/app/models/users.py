import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
import enum


class UserRole(str, enum.Enum):
    superadmin = "superadmin"
    admin = "admin"
    manager = "manager"
    sales_man = "sales_man"


# Base user table with common fields
class User(Base):
    __tablename__ = "users"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True, default=uuid.uuid4)
    first_name = Column(String, index=True)
    last_name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password = Column(String)
    role = Column(Enum(UserRole), index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships to role-specific tables
    superadmin_profile = relationship("SuperAdmin", back_populates="user", uselist=False)
    admin_profile = relationship("Admin", back_populates="user", uselist=False)
    manager_profile = relationship("Manager", back_populates="user", uselist=False)
    sales_profile = relationship("SalesMan", back_populates="user", uselist=False)


class SuperAdmin(Base):
    __tablename__ = "superadmins"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"), primary_key=True)
    # permissions = Column(String, default="all")
    # department = Column(String)
    
    user = relationship("User", back_populates="superadmin_profile")


class Admin(Base):
    __tablename__ = "admins"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"), primary_key=True)
    # created_by_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"))
    # department = Column(String)
    # access_level = Column(String, default="full")
    
    # Relationship to managers created by this admin
    created_managers = relationship("Manager", back_populates="created_by")
    user = relationship("User", back_populates="admin_profile")


class Manager(Base):
    __tablename__ = "managers"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"), primary_key=True)
    created_by_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"))
    # team_size = Column(String, default="0")
    # region = Column(String)
    
    # Relationships
    created_by = relationship("Admin", back_populates="created_managers")
    sales_team = relationship("SalesMan", back_populates="manager")
    user = relationship("User", back_populates="manager_profile")


class SalesMan(Base):
    __tablename__ = "sales_men"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("users.id"), primary_key=True)
    manager_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("managers.id"))
    # target_quota = Column(String, default="0")
    # current_sales = Column(String, default="0")
    # region = Column(String)
    
    # Relationships
    manager = relationship("Manager", back_populates="sales_team")
    user = relationship("User", back_populates="sales_profile")