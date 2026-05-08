from pydantic import BaseModel


class OrderStatusBreakdownItem(BaseModel):
    status: str
    count: int


class DashboardStats(BaseModel):
    total_leads: int
    unassigned_leads: int
    pending_approvals: int
    active_hunters: int
    converted_leads_this_month: int
    total_order_value_pending: float
    total_order_value_approved: float
    order_status_breakdown: list[OrderStatusBreakdownItem]
