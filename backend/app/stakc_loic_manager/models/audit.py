from datetime import datetime

from sqlalchemy import BigInteger, Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.orm import synonym

from ..core.database import Base


class ActivityLog(Base):
    __tablename__ = "activity_log"
    __table_args__ = {"schema": "public"}

    log_id = Column("log_id", Integer, primary_key=True, autoincrement=True)
    id = synonym("log_id")
    activity_id = synonym("log_id")
    entity_type = Column(String(30), nullable=True)
    entity_id = Column(String(30), nullable=True)
    action = Column(String(50), nullable=True)
    actor_id = Column(String(20))
    actor_role = Column(String(20))
    actor_name = Column(String(100))
    old_value = Column(Text)
    new_value = Column(Text)
    field_changed = Column(String(100))
    note = Column(Text)
    related_entity_type = Column(String(30))
    related_entity_id = Column(String(30))
    timestamp = Column(DateTime, default=datetime.utcnow)


class ManagerNote(Base):
    __tablename__ = "manager_notes"
    __table_args__ = {"schema": "public"}

    note_id = Column("note_id", Integer, primary_key=True, autoincrement=True)
    id = synonym("note_id")
    entity_type = Column(String(30), nullable=True)
    entity_id = Column(String(30), nullable=True)
    note_type = Column(String(30))
    note_text = Column(Text, nullable=True)
    is_private = Column(Boolean)
    created_by = Column(String(20))
    created_by_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
