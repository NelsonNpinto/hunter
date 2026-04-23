from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_leads: int
    unassigned_leads: int
    pending_approvals: int
    active_hunters: int
    converted_leads_this_month: int
    total_order_value_pending: float
    total_order_value_approved: float
