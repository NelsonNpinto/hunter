from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, Numeric, String

from ..core.database import Base


class Manager(Base):
    __tablename__ = "managers"

    manager_id = Column(String(20), primary_key=True)
    manager_name = Column(String(100), nullable=False)
    region = Column(String(50))
    approval_limit = Column(Numeric(14, 2))
    discount_cap_pct = Column(Numeric(6, 2))
    phone = Column(String(20))
    email = Column(String(150))
    status = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class Hunter(Base):
    __tablename__ = "hunters"

    hunter_id = Column(String(20), primary_key=True)
    name = Column(String(100), nullable=False)
    manager_id = Column(String(20), ForeignKey("managers.manager_id"), nullable=True)
    region = Column(String(50))
    specialization = Column(String(100))
    capacity = Column(Integer)
    cur_leads = Column(Integer, default=0)
    load_pct = Column(Numeric(5, 2))
    phone = Column(String(20))
    email = Column(String(150))
    join_date = Column(Date)
    status = Column(Boolean, default=True)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    primary_city = Column(String(100))
    availability_status = Column(String(20))


class Territory(Base):
    __tablename__ = "territories"

    territory_id = Column(String(20), primary_key=True)
    name = Column(String(100), nullable=False)
    city = Column(String(100))
    region = Column(String(50))
    manager_id = Column(String(20), ForeignKey("managers.manager_id"), nullable=True)
    primary_hunter = Column(String(20), ForeignKey("hunters.hunter_id"), nullable=True)
    secondary_hunter = Column(String(20), ForeignKey("hunters.hunter_id"), nullable=True)
    total_stores = Column(Integer)
    status = Column(String(20))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
