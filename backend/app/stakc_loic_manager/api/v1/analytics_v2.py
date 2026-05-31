"""
Analytics V2 — Consolidated endpoints for 4-tab analytics:
  1. Overview (manager cockpit)
  2. Sales Pipeline (leads + orders lifecycle)
  3. Team Performance (hunters + territories)
  4. Products & Inventory
All tables are in public schema.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional
from ...core.database import get_db
from ...api.v1.auth import get_current_user

router = APIRouter()

def q(db, sql, **kw):
    return db.execute(text(sql), kw).mappings().all()

def row(db, sql, **kw):
    r = db.execute(text(sql), kw).mappings().first()
    return dict(r) if r else {}

# Common filter params
FILTER_CLAUSE = """
    AND (:h IS NULL OR so.hunter_id=:h)
    AND (:ter IS NULL OR so.territory_id=:ter)
    AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
"""

# ── Filters (cascading) ───────────────────────────────────────────
@router.get("/filters/regions")
def filters_regions(db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, "SELECT DISTINCT region FROM public.hunters WHERE region IS NOT NULL ORDER BY region")
    return [r['region'] for r in rows]

@router.get("/filters/hunters")
def filters_hunters(region: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT hunter_id, name FROM public.hunters
        WHERE (:reg IS NULL OR region=:reg)
          AND (:ter IS NULL OR hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter
          ))
        ORDER BY name
    """, reg=region, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/filters/territories")
def filters_territories(region: Optional[str] = None,
                        db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT territory_id, name FROM public.territories
        WHERE (:reg IS NULL OR region=:reg)
        ORDER BY name
    """, reg=region)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════════
# TAB 1: OVERVIEW
# ═══════════════════════════════════════════════════════════════════

@router.get("/overview/kpis")
def overview_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  region: Optional[str] = None,
                  db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as total_revenue,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.approved_at IS NOT NULL) as approved_orders,
          COALESCE(AVG(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as avg_order_value,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.approved_at IS NULL AND so.rejected_at IS NULL) as pending_approvals,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.rejected_at IS NOT NULL) as rejected_orders,
          COUNT(DISTINCT so.so_id) as total_orders
        FROM public.sales_order so
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h)
          AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    # Add lead conversion rate
    leads = row(db, """
        SELECT COUNT(*) as total_leads,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as converted_leads,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')/NULLIF(COUNT(*),0),1) as conversion_rate
        FROM public.party_master
        WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
    """, h=hunter_id, ter=territory_id, reg=region)
    return {**(r or {}), **(leads or {})}

@router.get("/overview/revenue-trend")
def overview_revenue_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                           hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                           region: Optional[str] = None,
                           db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT TO_CHAR(order_date, 'YYYY-MM-DD') as date,
          COALESCE(SUM(total_amount) FILTER (WHERE approved_at IS NOT NULL),0) as revenue,
          COUNT(*) as order_count
        FROM public.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY order_date ORDER BY order_date
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/overview/order-pipeline")
def overview_order_pipeline(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                            hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                            region: Optional[str] = None,
                            db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT CASE
          WHEN approved_at IS NOT NULL THEN 'APPROVED'
          WHEN rejected_at IS NOT NULL THEN 'REJECTED'
          ELSE 'PENDING'
        END as status, COUNT(*) as count, COALESCE(SUM(total_amount),0) as value
        FROM public.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY CASE
          WHEN approved_at IS NOT NULL THEN 'APPROVED'
          WHEN rejected_at IS NOT NULL THEN 'REJECTED'
          ELSE 'PENDING'
        END ORDER BY count DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/overview/top-hunters")
def overview_top_hunters(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT h.hunter_id, h.name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count
        FROM public.hunters h
        LEFT JOIN public.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        WHERE (:h IS NULL OR h.hunter_id=:h)
          AND (:ter IS NULL OR h.hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION ALL SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter))
          AND (:reg IS NULL OR h.region=:reg)
        GROUP BY h.hunter_id, h.name ORDER BY revenue DESC LIMIT 5
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/overview/revenue-by-territory")
def overview_revenue_by_territory(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                  region: Optional[str] = None,
                                  db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT t.territory_id, t.name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count
        FROM public.territories t
        LEFT JOIN public.sales_order so ON so.territory_id=t.territory_id
          AND so.order_date BETWEEN :f AND :t
        WHERE (:ter IS NULL OR t.territory_id=:ter)
          AND (:reg IS NULL OR t.region=:reg)
        GROUP BY t.territory_id, t.name ORDER BY revenue DESC
    """, f=from_date, t=to_date, ter=territory_id, reg=region)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════════
# TAB 2: SALES PIPELINE (Leads + Orders lifecycle)
# ═══════════════════════════════════════════════════════════════════

@router.get("/pipeline/lead-summary")
def pipeline_lead_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          region: Optional[str] = None,
                          db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT COUNT(*) FILTER (WHERE stage NOT IN ('CONVERTED','LOST')) as active_leads,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as converted,
          COUNT(*) FILTER (WHERE stage='LOST') as lost,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')/NULLIF(COUNT(*),0),1) as conversion_rate,
          COUNT(*) FILTER (WHERE assigned_hunter_id IS NULL) as unassigned
        FROM public.party_master
        WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
    """, h=hunter_id, ter=territory_id, reg=region)
    return r or {}

@router.get("/pipeline/lead-funnel")
def pipeline_lead_funnel(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT stage, COUNT(*) as count FROM public.party_master
        WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
        GROUP BY stage ORDER BY count DESC
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/pipeline/lead-trend")
def pipeline_lead_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                        hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                        region: Optional[str] = None,
                        db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT TO_CHAR(DATE_TRUNC('week', created_at), 'YYYY-MM-DD') as week,
          COUNT(*) as new_leads,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as converted
        FROM public.party_master
        WHERE party_type='LEAD' AND created_at::date BETWEEN :f AND :t
          AND (:h IS NULL OR assigned_hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
        GROUP BY DATE_TRUNC('week', created_at) ORDER BY week
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/pipeline/lead-aging")
def pipeline_lead_aging(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                        hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                        region: Optional[str] = None,
                        db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT stage,
          COUNT(*) FILTER (WHERE NOW()-created_at < INTERVAL '7 days') as bucket_0_7,
          COUNT(*) FILTER (WHERE NOW()-created_at BETWEEN INTERVAL '7 days' AND INTERVAL '30 days') as bucket_7_30,
          COUNT(*) FILTER (WHERE NOW()-created_at BETWEEN INTERVAL '30 days' AND INTERVAL '60 days') as bucket_30_60,
          COUNT(*) FILTER (WHERE NOW()-created_at > INTERVAL '60 days') as bucket_60_plus
        FROM public.party_master WHERE party_type='LEAD'
          AND stage NOT IN ('CONVERTED','LOST')
          AND (:h IS NULL OR assigned_hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
        GROUP BY stage ORDER BY stage
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/pipeline/lead-sources")
def pipeline_lead_sources(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          region: Optional[str] = None,
                          db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(source,'Unknown') as source, COUNT(*) as count,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')/NULLIF(COUNT(*),0),1) as conversion_rate
        FROM public.party_master WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
        GROUP BY source ORDER BY count DESC
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/pipeline/order-summary")
def pipeline_order_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                           hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                           region: Optional[str] = None,
                           db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT COUNT(*) as total_orders,
          COALESCE(SUM(total_amount),0) as total_value,
          COALESCE(AVG(total_amount),0) as avg_order_value,
          COUNT(*) FILTER (WHERE approved_at IS NOT NULL) as approved,
          COUNT(*) FILTER (WHERE rejected_at IS NOT NULL) as rejected,
          COUNT(*) FILTER (WHERE approved_at IS NULL AND rejected_at IS NULL) as pending
        FROM public.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return r or {}

@router.get("/pipeline/approval-metrics")
def pipeline_approval_metrics(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              region: Optional[str] = None,
                              db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT
          COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as avg_hours,
          COALESCE(ROUND(MIN(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as min_hours,
          COALESCE(ROUND(MAX(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as max_hours,
          COUNT(*) as count
        FROM public.sales_order
        WHERE approved_at IS NOT NULL AND submitted_at IS NOT NULL
          AND order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    buckets = q(db, """
        SELECT
          CASE
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 2  THEN '< 2h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 6  THEN '2-6h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 24 THEN '6-24h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 72 THEN '1-3d'
            ELSE '3d+'
          END as bucket,
          COUNT(*) as count
        FROM public.sales_order
        WHERE approved_at IS NOT NULL AND submitted_at IS NOT NULL
          AND order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY 1
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return {**(r or {}), "distribution": [dict(b) for b in buckets]}

@router.get("/pipeline/discount-exceptions")
def pipeline_discount_exceptions(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                 hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                 region: Optional[str] = None,
                                 db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(de.status, 'UNKNOWN') as status, COUNT(*) as count,
          COALESCE(AVG(de.requested_discount_pct),0) as avg_requested_pct,
          COALESCE(AVG(de.approved_discount_pct),0) as avg_approved_pct
        FROM public.discount_exceptions de
        LEFT JOIN public.sales_order so ON so.so_id=de.so_id
        WHERE COALESCE(de.created_at, so.order_date) BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY COALESCE(de.status, 'UNKNOWN') ORDER BY count DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]


@router.get("/pipeline/lost-reasons")
def pipeline_lost_reasons(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          region: Optional[str] = None,
                          db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(NULLIF(TRIM(lost_reason), ''), 'Not Specified') as reason,
          COUNT(*) as count
        FROM public.party_master
        WHERE party_type='LEAD' AND stage='LOST'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR territory_id IN (SELECT territory_id FROM public.territories WHERE region=:reg))
        GROUP BY 1 ORDER BY count DESC LIMIT 12
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]


@router.get("/pipeline/discount-rule-effectiveness")
def pipeline_discount_rule_effectiveness(
    from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
    region: Optional[str] = None,
    db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT
          dr.rule_id,
          COALESCE(NULLIF(TRIM(dr.rule_name),''), 'Rule #' || dr.rule_id::text) AS rule_name,
          COALESCE(dr.scope_type, 'GENERAL') AS scope_type,
          COALESCE(dr.max_discount_pct, 0) AS max_discount_pct,
          COALESCE(dr.approval_threshold_pct, 0) AS approval_threshold_pct,
          COUNT(de.exception_id) AS total_exceptions,
          COUNT(de.exception_id) FILTER (WHERE de.status = 'APPROVED') AS approved_count,
          COUNT(de.exception_id) FILTER (WHERE de.status = 'REJECTED') AS rejected_count,
          COUNT(de.exception_id) FILTER (WHERE de.status IS NULL OR de.status NOT IN ('APPROVED','REJECTED')) AS pending_count,
          ROUND(100.0 * COUNT(de.exception_id) FILTER (WHERE de.status = 'APPROVED') / NULLIF(COUNT(de.exception_id), 0), 1) AS approval_rate,
          ROUND(COALESCE(AVG(de.requested_discount_pct), 0), 2) AS avg_requested_pct,
          ROUND(COALESCE(AVG(de.approved_discount_pct) FILTER (WHERE de.status = 'APPROVED'), 0), 2) AS avg_approved_pct,
          ROUND(COALESCE(AVG(de.variance_pct), 0), 2) AS avg_variance_pct
        FROM public.discount_rules dr
        LEFT JOIN public.discount_exceptions de
          ON de.rule_id = dr.rule_id
          AND COALESCE(de.created_at, NOW()) BETWEEN :f AND :t
          AND (:h IS NULL OR de.requested_by = :h)
          AND (:ter IS NULL OR de.so_id IN (SELECT so_id FROM public.sales_order WHERE territory_id = :ter))
          AND (:reg IS NULL OR de.so_id IN (SELECT so_id FROM public.sales_order so
               JOIN public.hunters hu ON hu.hunter_id = so.hunter_id WHERE hu.region = :reg))
        GROUP BY dr.rule_id, dr.rule_name, dr.scope_type, dr.max_discount_pct, dr.approval_threshold_pct
        ORDER BY total_exceptions DESC, dr.rule_id
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════════
# TAB 3: TEAM PERFORMANCE (Hunters + Territories)
# ═══════════════════════════════════════════════════════════════════

@router.get("/team/kpis")
def team_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
              region: Optional[str] = None,
              db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT COUNT(*) FILTER (WHERE status=true) as active_hunters,
          COALESCE(AVG(load_pct) FILTER (WHERE status=true),0) as avg_load_pct,
          COALESCE(SUM(cur_leads) FILTER (WHERE status=true),0) as total_active_leads
        FROM public.hunters
        WHERE (:h IS NULL OR hunter_id=:h)
          AND (:ter IS NULL OR hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION ALL SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter))
          AND (:reg IS NULL OR region=:reg)
    """, h=hunter_id, ter=territory_id, reg=region)
    visits = row(db, """
        SELECT COUNT(*) as total_visits FROM public.visit_log
        WHERE visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
          AND (:reg IS NULL OR hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return {**(r or {}), **(visits or {})}

@router.get("/team/hunter-rankings")
def team_hunter_rankings(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT h.hunter_id, h.name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count,
          COUNT(DISTINCT v.visit_id) as visit_count,
          ROUND(100.0*COUNT(DISTINCT pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(DISTINCT pm.party_id) FILTER (WHERE pm.party_type='LEAD'),0),1) as conversion_rate,
          h.cur_leads as active_leads,
          h.capacity,
          COALESCE(h.load_pct,0) as load_pct
        FROM public.hunters h
        LEFT JOIN public.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        LEFT JOIN public.visit_log v ON v.hunter_id=h.hunter_id AND v.visit_date BETWEEN :f AND :t
        LEFT JOIN public.party_master pm ON pm.assigned_hunter_id=h.hunter_id
        WHERE h.status=true
          AND (:h IS NULL OR h.hunter_id=:h)
          AND (:ter IS NULL OR h.hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION ALL SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter))
          AND (:reg IS NULL OR h.region=:reg)
        GROUP BY h.hunter_id, h.name, h.cur_leads, h.capacity, h.load_pct
        ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/team/workload")
def team_workload(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  region: Optional[str] = None,
                  db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT hunter_id, name,
          COALESCE(cur_leads,0) as active_leads,
          COALESCE(capacity,0) as capacity,
          COALESCE(load_pct,0) as load_pct
        FROM public.hunters WHERE status=true
          AND (:h IS NULL OR hunter_id=:h)
          AND (:ter IS NULL OR hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION ALL SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter))
          AND (:reg IS NULL OR region=:reg)
        ORDER BY load_pct DESC
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/team/activity-trend")
def team_activity_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                        hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                        region: Optional[str] = None,
                        db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT TO_CHAR(DATE_TRUNC('week', v.visit_date), 'YYYY-MM-DD') as week,
          COUNT(*) as visits,
          COUNT(DISTINCT v.hunter_id) as active_hunters
        FROM public.visit_log v
        JOIN public.hunters h ON h.hunter_id=v.hunter_id
        WHERE v.visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR v.hunter_id=:h) AND (:ter IS NULL OR v.territory_id=:ter)
          AND (:reg IS NULL OR h.region=:reg)
        GROUP BY DATE_TRUNC('week', v.visit_date) ORDER BY week
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/team/territory-performance")
def team_territory_performance(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                               hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                               region: Optional[str] = None,
                               db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT t.territory_id, t.name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.approved_at IS NOT NULL),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count,
          COUNT(DISTINCT v.visit_id) as visit_count,
          COUNT(DISTINCT pm.party_id) FILTER (WHERE pm.party_type='LEAD' AND pm.stage='CONVERTED') as converted_leads,
          COUNT(DISTINCT pm.party_id) FILTER (WHERE pm.party_type='LEAD') as total_leads
        FROM public.territories t
        LEFT JOIN public.sales_order so ON so.territory_id=t.territory_id
          AND so.order_date BETWEEN :f AND :t
        LEFT JOIN public.visit_log v ON v.territory_id=t.territory_id
          AND v.visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR v.hunter_id=:h)
        LEFT JOIN public.party_master pm ON pm.territory_id=t.territory_id
        WHERE (:ter IS NULL OR t.territory_id=:ter)
          AND (:reg IS NULL OR t.region=:reg)
        GROUP BY t.territory_id, t.name ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/team/conversion-by-hunter")
def team_conversion_by_hunter(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              region: Optional[str] = None,
                              db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT h.name,
          COUNT(pm.party_id) as total_leads,
          COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED') as converted,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id),0),1) as conversion_rate
        FROM public.hunters h
        LEFT JOIN public.party_master pm ON pm.assigned_hunter_id=h.hunter_id AND pm.party_type='LEAD'
        WHERE h.status=true
          AND (:h IS NULL OR h.hunter_id=:h)
          AND (:ter IS NULL OR h.hunter_id IN (
            SELECT primary_hunter FROM public.territories WHERE territory_id=:ter
            UNION ALL SELECT secondary_hunter FROM public.territories WHERE territory_id=:ter))
          AND (:reg IS NULL OR h.region=:reg)
        GROUP BY h.hunter_id, h.name
        HAVING COUNT(pm.party_id) > 0
        ORDER BY conversion_rate DESC
    """, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════════
# TAB 4: PRODUCTS & INVENTORY
# ═══════════════════════════════════════════════════════════════════

@router.get("/products/kpis")
def products_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  region: Optional[str] = None,
                  db: Session = Depends(get_db), _=Depends(get_current_user)):
    r = row(db, """
        SELECT COUNT(DISTINCT pm.product_id) FILTER (WHERE pm.is_active=true) as active_products,
          COUNT(DISTINCT pm.category) as categories,
          COALESCE(AVG(p.margin_pct),0) as avg_margin_pct
        FROM public.product_master pm
        LEFT JOIN public.sales_order_line_pricing p ON p.product_id=pm.product_id
        LEFT JOIN public.sales_order_line sol ON sol.sol_id=p.sol_id
        LEFT JOIN public.sales_order so ON so.so_id=sol.so_id AND so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    inv = row(db, """
        SELECT COALESCE(SUM(quantity_available * unit_cost),0) as inventory_value,
          COUNT(DISTINCT variant_sku) FILTER (WHERE quantity_available < 5) as low_stock_count
        FROM public.finished_goods_inventory
    """)
    return {**(r or {}), **(inv or {})}

@router.get("/products/top-selling")
def products_top_selling(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT pm.product_id, pm.product_name, pm.category,
          COALESCE(SUM(p.line_total),0) as revenue,
          COALESCE(SUM(p.quantity),0) as qty_sold
        FROM public.product_master pm
        JOIN public.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN public.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN public.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.approved_at IS NOT NULL
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY pm.product_id, pm.product_name, pm.category
        ORDER BY revenue DESC LIMIT 10
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/products/by-category")
def products_by_category(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(pm.category,'Unknown') as category,
          COALESCE(SUM(p.line_total),0) as revenue,
          COALESCE(SUM(p.quantity),0) as qty
        FROM public.product_master pm
        JOIN public.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN public.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN public.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.approved_at IS NOT NULL
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY pm.category ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    rows = [dict(r) for r in rows]
    total = sum(r['revenue'] for r in rows) or 1
    for r in rows:
        r['share_pct'] = round(r['revenue']/total*100, 1)
    return rows

@router.get("/products/cost-composition")
def products_cost_composition(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              region: Optional[str] = None,
                              db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT pm.product_name,
          COALESCE(SUM(p.gold_amount_per_unit*p.quantity),0) as gold,
          COALESCE(SUM(p.diamond_amount_per_unit*p.quantity),0) as diamond,
          COALESCE(SUM(p.making_charges_per_unit*p.quantity),0) as making
        FROM public.product_master pm
        JOIN public.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN public.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN public.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.approved_at IS NOT NULL
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY pm.product_name ORDER BY (COALESCE(SUM(p.gold_amount_per_unit*p.quantity),0) + COALESCE(SUM(p.diamond_amount_per_unit*p.quantity),0) + COALESCE(SUM(p.making_charges_per_unit*p.quantity),0)) DESC LIMIT 8
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/products/karat-mix")
def products_karat_mix(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                       hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                       region: Optional[str] = None,
                       db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(g.gold_kt, 'Unknown') as karat, COUNT(*) as count,
          COALESCE(SUM(p.line_total),0) as revenue
        FROM public.sales_order so
        JOIN public.sales_order_line sol ON sol.so_id=so.so_id
        JOIN public.sales_order_line_gold g ON g.sol_id=sol.sol_id
        LEFT JOIN public.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t AND so.approved_at IS NOT NULL
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
          AND (:reg IS NULL OR so.hunter_id IN (SELECT hunter_id FROM public.hunters WHERE region=:reg))
        GROUP BY g.gold_kt ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id, reg=region)
    return [dict(r) for r in rows]

@router.get("/products/inventory-status")
def products_inventory_status(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              region: Optional[str] = None,
                              db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT COALESCE(pm.category,'Unknown') as category,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available >= 10) as in_stock,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available BETWEEN 1 AND 9) as low_stock,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available = 0) as out_of_stock
        FROM public.product_master pm
        LEFT JOIN public.finished_goods_inventory fg ON fg.product_id=pm.product_id
        WHERE pm.is_active=true
        GROUP BY pm.category ORDER BY category
    """)
    return [dict(r) for r in rows]

@router.get("/products/slow-moving")
def products_slow_moving(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         region: Optional[str] = None,
                         db: Session = Depends(get_db), _=Depends(get_current_user)):
    rows = q(db, """
        SELECT pm.product_id, pm.product_name, pm.category,
          COALESCE(fg.quantity_available,0) as stock_qty,
          COALESCE(EXTRACT(DAY FROM NOW()-MAX(so.order_date))::int, 999) as days_since_sale
        FROM public.product_master pm
        LEFT JOIN public.finished_goods_inventory fg ON fg.product_id=pm.product_id
        LEFT JOIN public.sales_order_line sol ON sol.product_id=pm.product_id
        LEFT JOIN public.sales_order so ON so.so_id=sol.so_id AND so.approved_at IS NOT NULL
        WHERE pm.is_active=true
        GROUP BY pm.product_id, pm.product_name, pm.category, fg.quantity_available
        HAVING MAX(so.order_date) < NOW()-INTERVAL '60 days' OR MAX(so.order_date) IS NULL
        ORDER BY days_since_sale DESC LIMIT 15
    """)
    return [dict(r) for r in rows]
