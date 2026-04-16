from sqlalchemy import Column, Date, Float, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class VisitLog(Base):
    __tablename__ = "visit_log"
    __table_args__ = {"schema": "sales_mgr"}

    visit_id: Mapped[str] = mapped_column(String, primary_key=True)
    visit_date = Column(Date)
    hunter_id = Column(String)
    party_id = Column(String)
    territory_id = Column(String)
    visit_type = Column(String)
    checkin_time = Column(String)   # VARCHAR per spec (not Time)
    checkout_time = Column(String)  # VARCHAR per spec (not Time)
    checkin_lat = Column(Float)
    checkin_lng = Column(Float)
    outcome = Column(String)
    next_followup_date = Column(Date)
    remarks = Column(String)
