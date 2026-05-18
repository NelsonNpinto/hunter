from sqlalchemy import Column, String

from app.stakc_loic_manager.core.database import Base


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = {"schema": "public"}

    notification_id = Column(String(255), primary_key=True)
    notification_type = Column(String(255), nullable=True)
    sender_id = Column(String(255), nullable=True)
    recipient_id = Column(String(255), nullable=True)
    entity_type = Column(String(255), nullable=True)
    entity_id = Column(String(255), nullable=True)
    title = Column(String(255), nullable=True)
    message = Column(String(255), nullable=True)
    channel = Column(String(255), nullable=True)
    severity = Column(String(255), nullable=True)
    status = Column(String(255), nullable=True)
    sent_at = Column(String(255), nullable=True)
    delivered_at = Column(String(255), nullable=True)
    read_at = Column(String(255), nullable=True)
    action_url = Column(String(255), nullable=True)
    exception_status = Column(String(255), nullable=True)
    resolved_at = Column(String(255), nullable=True)
    resolved_by = Column(String(255), nullable=True)
    resolution_note = Column(String(255), nullable=True)
    created_at = Column(String(255), nullable=True)
