from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator, model_validator


# ---------------------------------------------------------------------------
# Discount Rule
# ---------------------------------------------------------------------------

class DiscountRuleResponse(BaseModel):
    rule_id: int
    rule_name: Optional[str] = None
    scope_type: Optional[str] = None
    scope_reference_id: Optional[str] = None
    max_discount_pct: Optional[float] = None
    approval_threshold_pct: Optional[float] = None
    min_margin_pct: Optional[float] = None
    effective_from: Optional[date] = None
    effective_to: Optional[date] = None
    priority: Optional[int] = None
    created_by: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class DiscountRuleCreateRequest(BaseModel):
    rule_name: str
    scope_type: str                          # GLOBAL | TERRITORY | HUNTER | CUSTOMER | PRODUCT
    scope_reference_id: Optional[str] = None
    max_discount_pct: float
    approval_threshold_pct: float
    min_margin_pct: Optional[float] = None
    effective_from: date
    effective_to: Optional[date] = None
    priority: Optional[int] = 1

    @model_validator(mode="after")
    def validate_threshold(self) -> "DiscountRuleCreateRequest":
        if self.approval_threshold_pct > self.max_discount_pct:
            raise ValueError("approval_threshold_pct must be <= max_discount_pct")
        return self


class DiscountRuleUpdateRequest(BaseModel):
    rule_name: Optional[str] = None
    max_discount_pct: Optional[float] = None
    approval_threshold_pct: Optional[float] = None
    min_margin_pct: Optional[float] = None
    effective_from: Optional[date] = None
    effective_to: Optional[date] = None
    priority: Optional[int] = None


class PaginatedDiscountRuleResponse(BaseModel):
    items: List[DiscountRuleResponse]
    total: int
    skip: int
    limit: int


# ---------------------------------------------------------------------------
# Discount Exception
# ---------------------------------------------------------------------------

VALID_EXCEPTION_DECISIONS = {"APPROVED", "REJECTED", "APPROVED_REDUCED"}


class DiscountExceptionResponse(BaseModel):
    exception_id: int
    so_id: Optional[str] = None
    sol_id: Optional[str] = None
    rule_id: Optional[int] = None
    standard_price: Optional[float] = None
    requested_price: Optional[float] = None
    requested_discount_pct: Optional[float] = None
    allowed_discount_pct: Optional[float] = None
    variance_pct: Optional[float] = None
    requested_by: Optional[str] = None
    reason: Optional[str] = None
    customer_context: Optional[str] = None
    status: Optional[str] = None
    decided_by: Optional[str] = None
    approved_discount_pct: Optional[float] = None
    decision_remarks: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PaginatedDiscountExceptionResponse(BaseModel):
    items: List[DiscountExceptionResponse]
    total: int
    skip: int
    limit: int


class DiscountExceptionDecideRequest(BaseModel):
    status: str
    approved_discount_pct: Optional[float] = None
    decision_remarks: str

    @field_validator("status")
    @classmethod
    def validate_decision_status(cls, v: str) -> str:
        if v not in VALID_EXCEPTION_DECISIONS:
            raise ValueError(f"status must be one of: {', '.join(sorted(VALID_EXCEPTION_DECISIONS))}")
        return v
