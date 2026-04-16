from typing import List, Optional

from pydantic import BaseModel


class HunterPerformanceRow(BaseModel):
    hunter_id: str
    hunter_name: Optional[str] = None
    region: Optional[str] = None
    primary_city: Optional[str] = None
    manager_id: Optional[str] = None
    # Lead metrics
    total_leads: int = 0
    active_leads: int = 0
    converted: int = 0
    lost: int = 0
    conversion_rate: float = 0.0
    stale_lead_count: int = 0
    # Order metrics
    total_orders_submitted: int = 0
    total_orders_approved: int = 0
    total_orders_rejected: int = 0
    total_approved_value: float = 0.0
    avg_order_value: float = 0.0
    # Visit metrics
    total_visits: int = 0


class TerritoryPerformanceRow(BaseModel):
    territory_id: str
    territory_name: Optional[str] = None
    region: Optional[str] = None
    city: Optional[str] = None
    # Lead metrics
    total_leads: int = 0
    active_leads: int = 0
    unassigned_leads: int = 0
    converted: int = 0
    conversion_rate: float = 0.0
    # Order/Customer metrics
    total_customers: int = 0
    total_orders: int = 0
    total_approved_value: float = 0.0


class OrderTrendPoint(BaseModel):
    period: str           # "2024-01" format
    orders_submitted: int = 0
    orders_approved: int = 0
    orders_rejected: int = 0
    total_value: float = 0.0
    avg_value: float = 0.0


class LeadFunnelStage(BaseModel):
    stage: str
    count: int = 0
    pct_of_total: float = 0.0
    total_estimated_value: float = 0.0


class ConversionRateStats(BaseModel):
    # All-time
    total_leads: int = 0
    converted: int = 0
    lost: int = 0
    in_pipeline: int = 0
    unassigned: int = 0
    overall_conversion_rate: float = 0.0
    # This month
    monthly_new_leads: int = 0
    monthly_converted: int = 0
    monthly_lost: int = 0
    monthly_conversion_rate: float = 0.0
    # Stale
    stale_leads: int = 0


# ---------------------------------------------------------------------------
# Order Summary schemas
# ---------------------------------------------------------------------------

class OrderSummaryResponse(BaseModel):
    # Aggregate counts
    total_submitted: int = 0
    total_approved: int = 0
    total_rejected: int = 0
    total_rework: int = 0
    total_pending: int = 0
    # Values
    total_approved_value: float = 0.0
    total_pending_value: float = 0.0
    # Rates
    approval_rate: float = 0.0
    rejection_rate: float = 0.0
    rework_rate: float = 0.0
    # Avg approval time (hours from submitted_at to approved_at)
    avg_approval_time_hours: float = 0.0
    # Monthly breakdown (reuses OrderTrendPoint)
    monthly_trend: List[OrderTrendPoint] = []


# ---------------------------------------------------------------------------
# Product Performance schemas
# ---------------------------------------------------------------------------

class ProductCategoryPerf(BaseModel):
    category: str
    order_count: int = 0
    total_quantity: int = 0
    total_revenue: float = 0.0
    avg_margin_pct: float = 0.0


class ProductTopItem(BaseModel):
    product_id: str
    product_name: Optional[str] = None
    category: Optional[str] = None
    qty_ordered: int = 0
    total_revenue: float = 0.0


class ProductPerformanceResponse(BaseModel):
    by_category: List[ProductCategoryPerf] = []
    top_10_by_quantity: List[ProductTopItem] = []
    bottom_10_by_quantity: List[ProductTopItem] = []


# ---------------------------------------------------------------------------
# Visit Summary schemas
# ---------------------------------------------------------------------------

class VisitByDimension(BaseModel):
    dimension: str       # hunter_name, territory_name, or outcome value
    dimension_id: Optional[str] = None
    count: int = 0
    pct_of_total: float = 0.0


class VisitSummaryResponse(BaseModel):
    total_visits: int = 0
    avg_visits_per_day: float = 0.0
    visits_by_outcome: List[VisitByDimension] = []
    visits_by_hunter: List[VisitByDimension] = []
    visits_by_territory: List[VisitByDimension] = []

