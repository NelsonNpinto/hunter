from typing import List, Optional

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Sub-items
# ---------------------------------------------------------------------------

class TerritoryStatsSummary(BaseModel):
    total_leads: int = 0
    active_leads: int = 0
    converted: int = 0
    conversion_rate: float = 0.0
    total_order_value: float = 0.0
    customer_count: int = 0


class TerritoryHunterItem(BaseModel):
    hunter_id: str
    name: Optional[str] = None
    role: str = "primary"   # 'primary' | 'secondary'
    availability_status: Optional[str] = None
    current_lead_count: Optional[int] = None

    model_config = {"from_attributes": True}


class TerritoryCustomerItem(BaseModel):
    customer_id: str
    customer_name: Optional[str] = None
    customer_type: Optional[str] = None
    city: Optional[str] = None
    status: Optional[str] = None
    outstanding_balance: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    model_config = {"from_attributes": True}


class TerritoryLeadItem(BaseModel):
    party_id: str
    party_name: Optional[str] = None
    stage: Optional[str] = None
    priority: Optional[str] = None
    assigned_hunter_id: Optional[str] = None
    hunter_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# List response
# ---------------------------------------------------------------------------

class TerritoryListResponse(BaseModel):
    territory_id: str
    name: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None
    manager_id: Optional[str] = None
    primary_hunter: Optional[str] = None          # hunter_id
    primary_hunter_name: Optional[str] = None     # joined
    secondary_hunter: Optional[str] = None        # hunter_id
    secondary_hunter_name: Optional[str] = None   # joined
    total_stores: Optional[int] = None
    customer_count: Optional[int] = None
    active_lead_count: Optional[int] = None
    status: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    model_config = {"from_attributes": True}


class PaginatedTerritoryResponse(BaseModel):
    items: List[TerritoryListResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Detail response
# ---------------------------------------------------------------------------

class TerritoryDetailResponse(TerritoryListResponse):
    stats: Optional[TerritoryStatsSummary] = None
    hunters: List[TerritoryHunterItem] = []
    customers: List[TerritoryCustomerItem] = []
    active_leads: List[TerritoryLeadItem] = []
