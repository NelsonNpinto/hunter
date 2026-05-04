from datetime import datetime

from sqlalchemy import BigInteger, Boolean, Column, DateTime, String, Text

from ..core.database import Base


class ActivityLog(Base):
    __tablename__ = "activity_log"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=False)
    action = Column(String(100), nullable=False)
    actor_id = Column(String(20))
    actor_role = Column(String(50))
    actor_name = Column(String(100))
    old_value = Column(Text)
    new_value = Column(Text)
    field_changed = Column(String(100))
    note = Column(Text)
    related_entity_type = Column(String(50))
    related_entity_id = Column(String(50))
    timestamp = Column(DateTime, default=datetime.utcnow)


class ManagerNote(Base):
    __tablename__ = "manager_notes"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=False)
    note_type = Column(String(50))
    note_text = Column(Text, nullable=False)
    is_private = Column(Boolean, default=False)
    created_by = Column(String(20))
    created_by_name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)
