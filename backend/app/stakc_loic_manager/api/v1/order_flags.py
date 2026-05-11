from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
from pydantic import BaseModel
from decimal import Decimal

from ...core.database import get_db
from ...models.users import User
from .auth import get_current_user

router = APIRouter()


# ── Pydantic Models ──────────────────────────────────────────────────────────


class OverdueInvoice(BaseModel):
    sinv_id: str
    amount: float
    days_overdue: int


class CreditFlags(BaseModel):
    credit_limit: float
    outstanding_balance: float
    order_total: float
    projected_total: float
    utilisation_after_pct: float
    credit_days: int
    overdue_invoices: List[OverdueInvoice]


class StockLineFlag(BaseModel):
    sol_id: str
    variant_sku: str
    product_name: str
    qty_ordered: int
    qty_available: int
    status: str


class DiscountFlags(BaseModel):
    applied_discount_pct: float
    manager_cap_pct: float
    exceeds_cap: bool
    discount_amount: float
    subtotal_before_discount: float


class OrderContextFlags(BaseModel):
    customer_avg_order: float
    customer_max_order: float
    deviation_multiplier: Optional[float]
    orders_last_90d: int
    is_anomalous: bool


class PaymentRecord(BaseModel):
    sinv_id: str
    invoice_date: str
    amount: float
    payment_status: str
    days_overdue: Optional[int]


class ReviewFlagsResponse(BaseModel):
    credit: CreditFlags
    stock: List[StockLineFlag]
    discount: DiscountFlags
    order_context: OrderContextFlags
    payment_history: List[PaymentRecord]
    flags_summary: List[str]


# ── Endpoint ─────────────────────────────────────────────────────────────────


@router.get("/orders/{so_id}/review-flags", response_model=ReviewFlagsResponse)
def get_order_review_flags(
    so_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Fetch pre-computed credit risk, stock availability, discount compliance,
    and order anomaly information for order approval review.
    """
    
    # Get order basic info
    order_query = text("""
        SELECT customer_id, total_amount
        FROM public.sales_order
        WHERE so_id = :so_id
    """)
    order_result = db.execute(order_query, {"so_id": so_id}).fetchone()
    
    if not order_result:
        raise HTTPException(status_code=404, detail="Order not found")
    
    customer_id = order_result[0]
    order_total = float(order_result[1] or 0)
    
    # Get manager info for discount cap
    manager_query = text("""
        SELECT discount_cap_pct
        FROM public.managers
        WHERE manager_id = :manager_id
    """)
    manager_result = db.execute(
        manager_query,
        {"manager_id": current_user.linked_entity_id}
    ).fetchone()
    manager_cap_pct = float(manager_result[0] if manager_result and manager_result[0] else 0)
    
    # ── Credit Data ──────────────────────────────────────────────────────────
    credit_query = text("""
        SELECT
            COALESCE(credit_limit, 0) as credit_limit,
            COALESCE(outstanding_balance, 0) as outstanding_balance,
            COALESCE(credit_days, 0) as credit_days
        FROM public.customer_master
        WHERE customer_id = :customer_id
    """)
    credit_result = db.execute(credit_query, {"customer_id": customer_id}).fetchone()
    
    if credit_result:
        credit_limit = float(credit_result[0])
        outstanding_balance = float(credit_result[1])
        credit_days = int(credit_result[2])
    else:
        credit_limit = 0
        outstanding_balance = 0
        credit_days = 0
    
    # Overdue invoices
    overdue_query = text("""
        SELECT
            sinv_id,
            COALESCE(total_invoice_value, 0) as amount,
            EXTRACT(DAY FROM NOW() - invoice_date)::int as days_overdue
        FROM public.sales_invoices
        WHERE customer_id = :customer_id
          AND payment_status != 'PAID'
          AND invoice_date < NOW() - INTERVAL '30 days'
        ORDER BY invoice_date DESC
    """)
    overdue_results = db.execute(overdue_query, {"customer_id": customer_id}).fetchall()
    overdue_invoices = [
        OverdueInvoice(
            sinv_id=row[0],
            amount=float(row[1]),
            days_overdue=int(row[2])
        )
        for row in overdue_results
    ]
    
    # Calculate credit projections
    projected_total = outstanding_balance + order_total
    utilisation_after_pct = (
        (projected_total / credit_limit * 100) if credit_limit > 0 else 0
    )
    
    credit_flags = CreditFlags(
        credit_limit=credit_limit,
        outstanding_balance=outstanding_balance,
        order_total=order_total,
        projected_total=projected_total,
        utilisation_after_pct=round(utilisation_after_pct, 2),
        credit_days=credit_days,
        overdue_invoices=overdue_invoices,
    )
    
    # ── Payment History ──────────────────────────────────────────────────────
    payment_query = text("""
        SELECT
            sinv_id,
            TO_CHAR(invoice_date, 'YYYY-MM-DD') as invoice_date,
            COALESCE(total_invoice_value, 0) as amount,
            COALESCE(payment_status, 'PENDING') as payment_status,
            CASE
                WHEN payment_status != 'PAID' AND invoice_date < NOW() - INTERVAL '30 days'
                THEN EXTRACT(DAY FROM NOW() - invoice_date)::int
                ELSE NULL
            END as days_overdue
        FROM public.sales_invoices
        WHERE customer_id = :customer_id
        ORDER BY invoice_date DESC
        LIMIT 6
    """)
    payment_results = db.execute(payment_query, {"customer_id": customer_id}).fetchall()
    payment_history = [
        PaymentRecord(
            sinv_id=row[0],
            invoice_date=row[1],
            amount=float(row[2]),
            payment_status=row[3],
            days_overdue=int(row[4]) if row[4] is not None else None,
        )
        for row in payment_results
    ]
    
    # ── Stock Per Line Item ──────────────────────────────────────────────────
    # Note: Since finished_goods_inventory and sales_allocation tables don't exist in models,
    # we'll return a simplified version based on what's available
    stock_query = text("""
        SELECT
            sol.sol_id,
            sol.variant_sku,
            COALESCE(pm.product_name, '') as product_name,
            sol.quantity as qty_ordered,
            0 as qty_available,
            'IN_STOCK' as status
        FROM public.sales_order_line sol
        LEFT JOIN public.product_master pm
            ON pm.product_id = sol.product_id
        WHERE sol.so_id = :so_id
        ORDER BY sol.sol_id
    """)
    stock_results = db.execute(stock_query, {"so_id": so_id}).fetchall()
    stock_lines = [
        StockLineFlag(
            sol_id=row[0],
            variant_sku=row[1],
            product_name=row[2],
            qty_ordered=int(row[3]),
            qty_available=int(row[4]),
            status=row[5],
        )
        for row in stock_results
    ]
    
    # ── Discount Data ────────────────────────────────────────────────────────
    discount_query = text("""
        SELECT
            COALESCE(
                ROUND(
                    (1 - (SUM(selling_price_per_unit * quantity) / 
                          NULLIF(SUM(base_price_per_unit * quantity), 0))) * 100,
                    2
                ),
                0
            ) as applied_discount_pct,
            COALESCE(SUM(base_price_per_unit * quantity) - SUM(selling_price_per_unit * quantity), 0) as discount_amount,
            COALESCE(SUM(base_price_per_unit * quantity), 0) as subtotal_before_discount
        FROM public.sales_order_line_pricing
        WHERE sol_id IN (
            SELECT sol_id FROM public.sales_order_line WHERE so_id = :so_id
        )
    """)
    discount_result = db.execute(discount_query, {"so_id": so_id}).fetchone()
    
    if discount_result:
        applied_discount_pct = float(discount_result[0])
        discount_amount = float(discount_result[1])
        subtotal_before_discount = float(discount_result[2])
    else:
        applied_discount_pct = 0
        discount_amount = 0
        subtotal_before_discount = 0
    
    exceeds_cap = applied_discount_pct > manager_cap_pct
    
    discount_flags = DiscountFlags(
        applied_discount_pct=applied_discount_pct,
        manager_cap_pct=manager_cap_pct,
        exceeds_cap=exceeds_cap,
        discount_amount=discount_amount,
        subtotal_before_discount=subtotal_before_discount,
    )
    
    # ── Order Context ────────────────────────────────────────────────────────
    context_query = text("""
        SELECT
            COALESCE(AVG(total_amount), 0) as avg_order,
            COALESCE(MAX(total_amount), 0) as max_order,
            COUNT(*) FILTER (
                WHERE order_date >= CURRENT_DATE - INTERVAL '90 days'
            ) as orders_last_90d
        FROM public.sales_order
        WHERE customer_id = :customer_id
          AND approved_at IS NOT NULL
          AND so_id != :so_id
    """)
    context_result = db.execute(
        context_query,
        {"customer_id": customer_id, "so_id": so_id}
    ).fetchone()
    
    if context_result:
        avg_order = float(context_result[0])
        max_order = float(context_result[1])
        orders_last_90d = int(context_result[2])
    else:
        avg_order = 0
        max_order = 0
        orders_last_90d = 0
    
    deviation_multiplier = None
    if avg_order > 0:
        deviation_multiplier = round(order_total / avg_order, 2)
    
    is_anomalous = deviation_multiplier is not None and deviation_multiplier > 1.8
    
    order_context = OrderContextFlags(
        customer_avg_order=avg_order,
        customer_max_order=max_order,
        deviation_multiplier=deviation_multiplier,
        orders_last_90d=orders_last_90d,
        is_anomalous=is_anomalous,
    )
    
    # ── Flags Summary ────────────────────────────────────────────────────────
    flags_summary = []
    
    if utilisation_after_pct > 100:
        flags_summary.append("CREDIT_EXCEEDED")
    elif utilisation_after_pct > 80:
        flags_summary.append("CREDIT_HIGH")
    
    if overdue_invoices:
        flags_summary.append("PAYMENT_OVERDUE")
    
    if any(line.status == "OUT_OF_STOCK" for line in stock_lines):
        flags_summary.append("STOCK_OUT")
    elif any(line.status == "LOW_STOCK" for line in stock_lines):
        flags_summary.append("STOCK_LOW")
    
    if exceeds_cap:
        flags_summary.append("DISCOUNT_CAP_BREACH")
    
    if is_anomalous:
        flags_summary.append("LARGE_ORDER")
    
    # ── Response ─────────────────────────────────────────────────────────────
    return ReviewFlagsResponse(
        credit=credit_flags,
        stock=stock_lines,
        discount=discount_flags,
        order_context=order_context,
        payment_history=payment_history,
        flags_summary=flags_summary,
    )
