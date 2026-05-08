from datetime import datetime

from sqlalchemy import Column, DateTime, String, Text

from app.stakc_loic_manager.core.database import Base


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = {"schema": "public"}

    notification_id = Column(String(20), primary_key=True)
    notification_type = Column(String(100), nullable=False)
    sender_id = Column(String(20))
    recipient_id = Column(String(20), nullable=False)
    entity_type = Column(String(50))
    entity_id = Column(String(50))
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    channel = Column(String(20), default="IN_APP")
    severity = Column(String(20), default="INFO")
    status = Column(String(20), default="UNREAD")
    sent_at = Column(DateTime)
    delivered_at = Column(DateTime)
    read_at = Column(DateTime)
    dismissed_at = Column(DateTime)
    action_url = Column(String(500))
    exception_status = Column(String(20))
    snoozed_until = Column(DateTime)
    resolved_at = Column(DateTime)
    resolved_by = Column(String(20))
    escalated_to = Column(String(20))
    resolution_note = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
