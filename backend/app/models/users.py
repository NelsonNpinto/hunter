import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
import enum


class UserRole(str, enum.Enum):
    manager = "manager"
    sales_man = "sales_man"


# Base user table with common fields
class User(Base):
    __tablename__ = "users"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    first_name = Column(String, index=True)
    last_name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password = Column(String)
    role = Column(Enum(UserRole), index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships to role-specific tables
    manager_profile = relationship("Manager", back_populates="user", uselist=False)
    sales_profile = relationship("SalesMan", back_populates="user", uselist=False)


class Manager(Base):
    __tablename__ = "managers"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True)
    
    # Relationships
    sales_team = relationship("SalesMan", back_populates="manager")
    user = relationship("User", back_populates="manager_profile")


class SalesMan(Base):
    __tablename__ = "sales_men"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True)
    manager_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("managers.id"))
    # target_quota = Column(String, default="0")
    # current_sales = Column(String, default="0")
    # region = Column(String)
    
    # Relationships
    manager = relationship("Manager", back_populates="sales_team")
    user = relationship("User", back_populates="sales_profile")
    assignments = relationship("Assignment", back_populates="salesman", cascade="all, delete-orphan")


class Assignment(Base):
    __tablename__ = "assignments"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True, default=uuid.uuid4)
    salesman_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("sales_men.id"))
    customer_id = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    salesman = relationship("SalesMan", back_populates="assignments")