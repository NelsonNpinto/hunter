from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Optional
from ...core.database import get_db
from ...api.v1.auth import get_current_user

router = APIRouter()

def get_manager_region(db, user):
    from ...models import Manager
    m = db.query(Manager).filter(Manager.manager_id == user.linked_entity_id).first()
    return m.region if m else None

def q(db, sql, user=None, **kw):

    if user and user.user_type == 'MANAGER':
        reg = get_manager_region(db, user)
        if reg:
            kw['reg'] = reg
            # Apply automatic filters based on common patterns
            import re
            
            # Pattern: (:h IS NULL OR h.hunter_id=:h)
            sql = re.sub(r'\(:h IS NULL OR ([a-zA-Z0-9_]+\.)?hunter_id=:h\)', 
                         r'(\g<0> AND \g<1>hunter_id IN (SELECT hunter_id FROM sales_mgr.hunters WHERE region=:reg))', sql)
            
            # Pattern: (:h IS NULL OR assigned_hunter_id=:h)
            sql = re.sub(r'\(:h IS NULL OR ([a-zA-Z0-9_]+\.)?assigned_hunter_id=:h\)', 
                         r'(\g<0> AND \g<1>assigned_hunter_id IN (SELECT hunter_id FROM sales_mgr.hunters WHERE region=:reg))', sql)

            # Pattern: (:ter IS NULL OR t.territory_id=:ter)
            sql = re.sub(r'\(:ter IS NULL OR ([a-zA-Z0-9_]+\.)?territory_id=:ter\)', 
                         r'(\g<0> AND \g<1>territory_id IN (SELECT territory_id FROM sales_mgr.territories WHERE region=:reg))', sql)

            # If it's the hunters table directly: sales_mgr.hunters h WHERE status=true
            def insert_region_filter(match):
                alias = match.group(1)
                rest = match.group(2)
                prefix = f"{alias}." if alias else ""
                return f"FROM sales_mgr.hunters {alias or ''}{rest} WHERE {prefix}region=:reg AND "
            
            sql = re.sub(r'FROM sales_mgr\.hunters(?:\s+(?!WHERE\b)([a-zA-Z0-9_]+))?(.*?)\s+WHERE\s+',
                         insert_region_filter, sql, flags=re.DOTALL | re.IGNORECASE)
                         
            # Filter territories dropdown
            if 'SELECT territory_id, name FROM sales_mgr.territories' in sql:
                 sql = sql.replace('WHERE', 'WHERE region=:reg AND').replace('ORDER BY', 'WHERE region=:reg ORDER BY')
            # Filter hunters dropdown
            if 'FROM sales_mgr.hunters WHERE status = true' in sql:
                 sql = sql.replace('WHERE status = true', 'WHERE status = true AND region=:reg')


    return db.execute(text(sql), kw).mappings().all()

def row(db, sql, user=None, **kw):

    if user and user.user_type == 'MANAGER':
        reg = get_manager_region(db, user)
        if reg:
            kw['reg'] = reg
            # Apply automatic filters based on common patterns
            import re
            
            # Pattern: (:h IS NULL OR h.hunter_id=:h)
            sql = re.sub(r'\(:h IS NULL OR ([a-zA-Z0-9_]+\.)?hunter_id=:h\)', 
                         r'(\g<0> AND \g<1>hunter_id IN (SELECT hunter_id FROM sales_mgr.hunters WHERE region=:reg))', sql)
            
            # Pattern: (:h IS NULL OR assigned_hunter_id=:h)
            sql = re.sub(r'\(:h IS NULL OR ([a-zA-Z0-9_]+\.)?assigned_hunter_id=:h\)', 
                         r'(\g<0> AND \g<1>assigned_hunter_id IN (SELECT hunter_id FROM sales_mgr.hunters WHERE region=:reg))', sql)

            # Pattern: (:ter IS NULL OR t.territory_id=:ter)
            sql = re.sub(r'\(:ter IS NULL OR ([a-zA-Z0-9_]+\.)?territory_id=:ter\)', 
                         r'(\g<0> AND \g<1>territory_id IN (SELECT territory_id FROM sales_mgr.territories WHERE region=:reg))', sql)

            # If it's the hunters table directly: sales_mgr.hunters h WHERE status=true
            def insert_region_filter(match):
                alias = match.group(1)
                rest = match.group(2)
                prefix = f"{alias}." if alias else ""
                return f"FROM sales_mgr.hunters {alias or ''}{rest} WHERE {prefix}region=:reg AND "
            
            sql = re.sub(r'FROM sales_mgr\.hunters(?:\s+(?!WHERE\b)([a-zA-Z0-9_]+))?(.*?)\s+WHERE\s+',
                         insert_region_filter, sql, flags=re.DOTALL | re.IGNORECASE)
                         
            # Filter territories dropdown
            if 'SELECT territory_id, name FROM sales_mgr.territories' in sql:
                 sql = sql.replace('WHERE', 'WHERE region=:reg AND').replace('ORDER BY', 'WHERE region=:reg ORDER BY')
            # Filter hunters dropdown
            if 'FROM sales_mgr.hunters WHERE status = true' in sql:
                 sql = sql.replace('WHERE status = true', 'WHERE status = true AND region=:reg')


    r = db.execute(text(sql), kw).mappings().first()
    return dict(r) if r else {}

# ── Filters ────────────────────────────────────────────────────
@router.get("/filters/hunters")
def filters_hunters(db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, "SELECT hunter_id, name FROM sales_mgr.hunters ORDER BY name")
    return [dict(r) for r in rows]

@router.get("/filters/territories")
def filters_territories(db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, "SELECT territory_id, name FROM sales_mgr.territories ORDER BY name")
    return [dict(r) for r in rows]

# ── Orders ─────────────────────────────────────────────────────
@router.get("/orders/summary")
def orders_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                   hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                   db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COUNT(*) as order_count, COALESCE(SUM(total_amount),0) as total_amount,
          COALESCE(AVG(total_amount),0) as aov,
          COUNT(*) FILTER (WHERE status='APPROVED') as approved_count,
          COUNT(*) FILTER (WHERE status='SUBMITTED') as submitted_count,
          COUNT(*) FILTER (WHERE status IN ('PENDING_APPROVAL','SUBMITTED')) as pending_count,
          COUNT(*) FILTER (WHERE status='REJECTED') as rejected_count
        FROM sales_mgr.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return r or {}

@router.get("/orders/trend")
def orders_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                 hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT order_date::text as date, COALESCE(SUM(total_amount),0) as total_amount, COUNT(*) as order_count
        FROM sales_mgr.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY order_date ORDER BY order_date
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/orders/by-status")
def orders_by_status(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                     hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                     db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT status, COUNT(*) as count, COALESCE(SUM(total_amount),0) as value
        FROM sales_mgr.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY status ORDER BY count DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/orders/composition")
def orders_composition(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                       hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                       db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(so.order_date,'YYYY-MM') as period,
          COALESCE(SUM(p.gold_amount_per_unit*p.quantity),0) as gold,
          COALESCE(SUM(p.diamond_amount_per_unit*p.quantity),0) as diamond,
          COALESCE(SUM(p.making_charges_per_unit*p.quantity),0) as making
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id IN (
          SELECT sol_id FROM sales_mgr.sales_order_line WHERE so_id=so.so_id)
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
        GROUP BY period ORDER BY period
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/orders/discount-leakage")
def orders_discount_leakage(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                            hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                            db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.party_name as customer_name,
          COALESCE(SUM((p.selling_price_per_unit - p.final_amount/NULLIF(p.quantity,0))*p.quantity),0) as discount_amount,
          COALESCE(SUM(p.line_total),0) as subtotal
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        JOIN party_master pm ON pm.party_id=so.party_id
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h)
        GROUP BY pm.party_name ORDER BY discount_amount DESC LIMIT 10
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

# ── Customers ──────────────────────────────────────────────────
@router.get("/customers/summary")
def customers_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                      hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                      db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        WITH customer_base AS (
          SELECT pm.party_id, pm.status, pm.created_at,
            COALESCE(SUM(so.total_amount) FILTER (
              WHERE so.status='APPROVED' AND so.order_date BETWEEN :f AND :t
            ),0) as approved_revenue
          FROM party_master pm
          LEFT JOIN sales_mgr.sales_order so ON so.party_id=pm.party_id
          WHERE pm.party_type='CUSTOMER'
            AND (:h IS NULL OR pm.assigned_hunter_id=:h)
            AND (:ter IS NULL OR pm.territory_id=:ter)
          GROUP BY pm.party_id, pm.status, pm.created_at
        )
        SELECT COUNT(*) FILTER (WHERE status='ACTIVE') as active_count,
          COUNT(*) FILTER (WHERE created_at::date BETWEEN :f AND :t) as new_count,
          COALESCE(SUM(approved_revenue),0) as approved_revenue,
          COALESCE(AVG(approved_revenue),0) as avg_customer_revenue
        FROM customer_base
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return r or {}

@router.get("/customers/by-type")
def customers_by_type(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                      hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                      db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(pm.customer_type,'UNKNOWN') as customer_type,
          COUNT(DISTINCT pm.party_id) as count,
          COALESCE(SUM(so.total_amount),0) as revenue
        FROM party_master pm
        LEFT JOIN sales_mgr.sales_order so ON so.party_id=pm.party_id
          AND so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        WHERE pm.party_type='CUSTOMER'
          AND (:h IS NULL OR pm.assigned_hunter_id=:h)
        GROUP BY pm.customer_type ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/customers/acquisition")
def customers_acquisition(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(created_at,'YYYY-MM') as month, COUNT(*) as new_count
        FROM party_master
        WHERE party_type='CUSTOMER' AND created_at::date BETWEEN :f AND :t
          AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY month ORDER BY month
    """, f=from_date, t=to_date, h=hunter_id)
    result = [dict(r) for r in rows]
    total = 0
    for r in result:
        total += r['new_count']
        r['cumulative'] = total
    return result

@router.get("/customers/top10")
def customers_top10(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.party_name as customer_name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as total_revenue,
          COUNT(DISTINCT so.so_id) as order_count
        FROM party_master pm
        LEFT JOIN sales_mgr.sales_order so ON so.party_id=pm.party_id AND so.order_date BETWEEN :f AND :t
        WHERE pm.party_type='CUSTOMER'
          AND (:h IS NULL OR pm.assigned_hunter_id=:h)
          AND (:ter IS NULL OR pm.territory_id=:ter)
        GROUP BY pm.party_name ORDER BY total_revenue DESC LIMIT 10
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/customers/by-price-tier")
def customers_by_price_tier(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                            hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                            db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT CASE WHEN aov < 50000 THEN 'Standard' WHEN aov < 200000 THEN 'Premium' ELSE 'VIP' END as price_tier,
          COUNT(*) as count
        FROM (
          SELECT so.party_id, AVG(so.total_amount) as aov
          FROM sales_mgr.sales_order so
          WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
            AND (:h IS NULL OR so.hunter_id=:h)
          GROUP BY so.party_id
        ) x GROUP BY price_tier ORDER BY count DESC
    """, f=from_date, t=to_date, h=hunter_id)
    rows = [dict(r) for r in rows]
    total = sum(r['count'] for r in rows)
    for r in rows:
        r['share_pct'] = round(r['count']/total*100, 1) if total else 0
    return rows

# ── Hunters ────────────────────────────────────────────────────
@router.get("/hunters/summary")
def hunters_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COUNT(*) as total_hunters, COALESCE(AVG(load_pct),0) as avg_load_pct,
          COALESCE(SUM(cur_leads),0) as total_active_leads,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as total_revenue,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.status IN ('PENDING_APPROVAL','SUBMITTED')) as pending_approvals
        FROM sales_mgr.hunters h
        LEFT JOIN sales_mgr.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        WHERE (:h IS NULL OR h.hunter_id=:h)
    """, f=from_date, t=to_date, h=hunter_id)
    return r or {}

@router.get("/hunters/ranking")
def hunters_ranking(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT h.hunter_id, h.name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count,
          COALESCE(h.load_pct,0) as load_pct,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id),0),1) as conversion_rate
        FROM sales_mgr.hunters h
        LEFT JOIN sales_mgr.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        LEFT JOIN party_master pm ON pm.assigned_hunter_id=h.hunter_id
        WHERE (:h IS NULL OR h.hunter_id=:h)
        GROUP BY h.hunter_id, h.name, h.load_pct
        ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/hunters/workload")
def hunters_workload(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                     hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                     db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT hunter_id, name, COALESCE(cur_leads,0) as cur_leads,
          COALESCE(capacity,0) as capacity, COALESCE(load_pct,0) as load_pct
        FROM sales_mgr.hunters WHERE status=true
          AND (:h IS NULL OR hunter_id=:h)
        ORDER BY load_pct DESC
    """, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/hunters/activity-trend")
def hunters_activity_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                           hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                           db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(DATE_TRUNC('week',v.visit_date),'YYYY-MM-DD') as week,
          v.hunter_id, h.name, COUNT(*) as visit_count
        FROM sales_mgr.visit_log v
        JOIN sales_mgr.hunters h ON h.hunter_id=v.hunter_id
        WHERE v.visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR v.hunter_id=:h)
        GROUP BY week, v.hunter_id, h.name ORDER BY week, h.name
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/hunters/visit-outcomes")
def hunters_visit_outcomes(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                           hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                           db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT v.hunter_id, h.name,
          COUNT(*) FILTER (WHERE v.outcome='CONVERTED') as converted,
          COUNT(*) FILTER (WHERE v.outcome='FOLLOW_UP') as followup,
          COUNT(*) FILTER (WHERE v.outcome IS NULL OR v.outcome NOT IN ('CONVERTED','FOLLOW_UP')) as no_outcome
        FROM sales_mgr.visit_log v
        JOIN sales_mgr.hunters h ON h.hunter_id=v.hunter_id
        WHERE v.visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR v.hunter_id=:h)
        GROUP BY v.hunter_id, h.name ORDER BY h.name
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/hunters/profile/{hunter_id_param}")
def hunters_profile(hunter_id_param: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT h.load_pct,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id),0),1) as conversion_rate,
          COALESCE(AVG(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as aov,
          COUNT(DISTINCT v.visit_id) as visit_count,
          0 as discount_pct,
          ROUND(100.0*COUNT(so.so_id) FILTER (WHERE so.status='REJECTED')
            /NULLIF(COUNT(so.so_id),0),1) as rejection_rate
        FROM sales_mgr.hunters h
        LEFT JOIN party_master pm ON pm.assigned_hunter_id=h.hunter_id
        LEFT JOIN sales_mgr.sales_order so ON so.hunter_id=h.hunter_id
        LEFT JOIN sales_mgr.visit_log v ON v.hunter_id=h.hunter_id
        WHERE h.hunter_id=:hid
        GROUP BY h.load_pct
    """, hid=hunter_id_param)
    return r or {}

@router.get("/hunters/availability")
def hunters_availability(db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(availability_status, 'UNKNOWN') as status, COUNT(*) as count
        FROM sales_mgr.hunters
        WHERE status=true
        GROUP BY availability_status
        ORDER BY count DESC
    """)
    return [dict(r) for r in rows]

@router.get("/hunters/conversion-by-territory")
def hunters_conversion_by_territory(territory_id: str = None,
                                     db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.name as territory_name,
          COUNT(pm.party_id) as total_leads,
          COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED') as converted_leads,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id),0),1) as conversion_rate
        FROM sales_mgr.territories t
        LEFT JOIN party_master pm ON pm.territory_id=t.territory_id AND pm.party_type='LEAD'
        WHERE (:ter IS NULL OR t.territory_id=:ter)
        GROUP BY t.territory_id, t.name
        HAVING COUNT(pm.party_id) > 0
        ORDER BY conversion_rate DESC
    """, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/leads/by-hunter")
def leads_by_hunter(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT h.name as hunter_name,
          COUNT(pm.party_id) as total_leads,
          COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED') as converted_leads,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id),0),1) as conversion_rate
        FROM sales_mgr.hunters h
        LEFT JOIN party_master pm ON pm.assigned_hunter_id=h.hunter_id AND pm.party_type='LEAD'
        WHERE (:h IS NULL OR h.hunter_id=:h)
        GROUP BY h.hunter_id, h.name
        ORDER BY total_leads DESC LIMIT 15
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/leads/interest-categories")
def leads_interest_categories(hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(interest_category, 'Unspecified') as category,
          COUNT(*) as count,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')/NULLIF(COUNT(*),0),1) as conversion_rate
        FROM party_master
        WHERE party_type='LEAD' AND stage NOT IN ('CONVERTED','LOST')
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY interest_category
        ORDER BY count DESC LIMIT 15
    """, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/orders/top-customers")
def orders_top_customers(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.party_name as customer_name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as total_value,
          COUNT(DISTINCT so.so_id) as order_count,
          COALESCE(AVG(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as avg_order_value
        FROM party_master pm
        JOIN sales_mgr.sales_order so ON so.party_id=pm.party_id
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h)
          AND (:ter IS NULL OR so.territory_id=:ter)
        GROUP BY pm.party_id, pm.party_name
        ORDER BY total_value DESC LIMIT 10
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/orders/approval-time")
def orders_approval_time(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT
          COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as avg_approval_hours,
          COALESCE(ROUND(MIN(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as min_approval_hours,
          COALESCE(ROUND(MAX(EXTRACT(EPOCH FROM (approved_at - submitted_at))/3600),1), 0) as max_approval_hours,
          COUNT(*) as approved_count
        FROM sales_mgr.sales_order
        WHERE status='APPROVED'
          AND approved_at IS NOT NULL AND submitted_at IS NOT NULL
          AND order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    buckets = q(db, user, """
        SELECT
          CASE
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 2  THEN '< 2h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 6  THEN '2-6h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 24 THEN '6-24h'
            WHEN EXTRACT(EPOCH FROM (approved_at-submitted_at))/3600 < 72 THEN '1-3d'
            ELSE '3d+'
          END as bucket,
          COUNT(*) as count
        FROM sales_mgr.sales_order
        WHERE status='APPROVED'
          AND approved_at IS NOT NULL AND submitted_at IS NOT NULL
          AND order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h)
        GROUP BY 1
    """, f=from_date, t=to_date, h=hunter_id)
    return {**(r or {}), "distribution": [dict(b) for b in buckets]}

# ── Products ───────────────────────────────────────────────────
@router.get("/products/summary")
def products_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                     hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                     db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COUNT(DISTINCT pm.category) as active_categories,
          COUNT(DISTINCT pm.product_id) FILTER (WHERE pm.is_active=true) as active_products,
          COALESCE(AVG(p.margin_pct),0) as avg_margin_pct
        FROM product_master pm
        LEFT JOIN sales_mgr.sales_order_line_pricing p ON p.product_id=pm.product_id
    """)
    slow = row(db, user, """
        SELECT COUNT(*) as slow_moving_count FROM product_master pm
        WHERE pm.is_active=true AND NOT EXISTS (
          SELECT 1 FROM sales_mgr.sales_order_line sol
          JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
          WHERE sol.product_id=pm.product_id AND so.order_date > NOW()-INTERVAL '90 days')
    """)
    top = row(db, user, """
        SELECT pm.product_name as top_sku_name, COALESCE(SUM(p.line_total),0) as top_sku_revenue
        FROM product_master pm
        JOIN sales_mgr.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN sales_mgr.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        GROUP BY pm.product_name ORDER BY top_sku_revenue DESC LIMIT 1
    """, f=from_date, t=to_date)
    if r:
        r['slow_moving_count'] = slow.get('slow_moving_count',0)
        r['top_sku_name'] = top.get('top_sku_name','—')
        r['top_sku_revenue'] = top.get('top_sku_revenue',0)
    return r or {}

@router.get("/products/top15")
def products_top15(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                   hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                   db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.product_id, pm.product_name, pm.category,
          COALESCE(SUM(p.line_total),0) as revenue,
          COALESCE(SUM(p.quantity),0) as qty
        FROM product_master pm
        JOIN sales_mgr.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN sales_mgr.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
          AND (:h IS NULL OR so.hunter_id=:h)
        GROUP BY pm.product_id, pm.product_name, pm.category
        ORDER BY revenue DESC LIMIT 15
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/products/by-category")
def products_by_category(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(pm.category,'UNKNOWN') as category,
          COALESCE(SUM(p.line_total),0) as revenue
        FROM product_master pm
        JOIN sales_mgr.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN sales_mgr.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        GROUP BY pm.category ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id)
    rows = [dict(r) for r in rows]
    total = sum(r['revenue'] for r in rows)
    for r in rows:
        r['share_pct'] = round(r['revenue']/total*100,1) if total else 0
    return rows

@router.get("/products/slow-moving")
def products_slow_moving(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.product_id, pm.product_name, pm.category,
          COALESCE(EXTRACT(DAY FROM NOW()-MAX(so.order_date))::int, 9999) as days_since_last_order
        FROM product_master pm
        LEFT JOIN sales_mgr.sales_order_line sol ON sol.product_id=pm.product_id
        LEFT JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id AND so.status='APPROVED'
        WHERE pm.is_active=true
        GROUP BY pm.product_id, pm.product_name, pm.category
        HAVING MAX(so.order_date) < NOW()-INTERVAL '30 days' OR MAX(so.order_date) IS NULL
        ORDER BY days_since_last_order DESC LIMIT 20
    """, f=from_date, t=to_date)
    return [dict(r) for r in rows]

@router.get("/products/cost-composition")
def products_cost_composition(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.product_name,
          COALESCE(SUM(p.gold_amount_per_unit*p.quantity),0) as gold_amt,
          COALESCE(SUM(p.diamond_amount_per_unit*p.quantity),0) as diamond_amt,
          COALESCE(SUM(p.making_charges_per_unit*p.quantity),0) as making_amt
        FROM product_master pm
        JOIN sales_mgr.sales_order_line_pricing p ON p.product_id=pm.product_id
        JOIN sales_mgr.sales_order_line sol ON sol.sol_id=p.sol_id
        JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        GROUP BY pm.product_name ORDER BY (gold_amt+diamond_amt+making_amt) DESC LIMIT 8
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/products/karat-trend")
def products_karat_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(so.order_date,'YYYY-MM') as month,
          COUNT(*) FILTER (WHERE g.gold_kt LIKE '18%') as kt_18,
          COUNT(*) FILTER (WHERE g.gold_kt LIKE '22%') as kt_22,
          COUNT(*) FILTER (WHERE g.gold_kt LIKE '14%') as kt_14
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        JOIN sales_mgr.sales_order_line_gold g ON g.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t
        GROUP BY month ORDER BY month
    """, f=from_date, t=to_date)
    return [dict(r) for r in rows]

# ── Territories ────────────────────────────────────────────────
@router.get("/territories/summary")
def territories_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                        hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                        db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, "SELECT COUNT(*) as total_count FROM sales_mgr.territories WHERE (:ter IS NULL OR territory_id=:ter)", ter=territory_id)
    cold = row(db, user, """
        SELECT COUNT(DISTINCT t.territory_id) as cold_count FROM sales_mgr.territories t
        WHERE NOT EXISTS (
          SELECT 1 FROM sales_mgr.visit_log v
          WHERE v.territory_id=t.territory_id AND v.visit_date > NOW()-INTERVAL '14 days')
        AND (:ter IS NULL OR t.territory_id=:ter)
    """, ter=territory_id)
    best = row(db, user, """
        SELECT t.name as best_territory_name, COALESCE(SUM(so.total_amount),0) as rev
        FROM sales_mgr.territories t
        JOIN sales_mgr.sales_order so ON so.territory_id=t.territory_id
          AND so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        GROUP BY t.name ORDER BY rev DESC LIMIT 1
    """, f=from_date, t=to_date)
    aov = row(db, user, """
        SELECT COALESCE(AVG(so.total_amount),0) as avg_aov FROM sales_mgr.sales_order so
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
          AND (:ter IS NULL OR so.territory_id=:ter)
    """, f=from_date, t=to_date, ter=territory_id)
    return {**(r or {}), **(cold or {}), **(best or {}), **(aov or {})}

@router.get("/territories/revenue")
def territories_revenue(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                        hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                        db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.territory_id, t.name,
          COALESCE(SUM(so.total_amount),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count,
          COALESCE(AVG(so.total_amount),0) as aov,
          COUNT(DISTINCT pm.party_id) FILTER (WHERE pm.party_type='CUSTOMER') as total_stores
        FROM sales_mgr.territories t
        LEFT JOIN sales_mgr.sales_order so ON so.territory_id=t.territory_id
          AND so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        LEFT JOIN party_master pm ON pm.territory_id=t.territory_id
        WHERE (:ter IS NULL OR t.territory_id=:ter)
        GROUP BY t.territory_id, t.name ORDER BY revenue DESC
    """, f=from_date, t=to_date, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/territories/visit-heatmap")
def territories_visit_heatmap(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.territory_id, t.name,
          TO_CHAR(DATE_TRUNC('week',v.visit_date),'Mon DD') as week_label,
          COUNT(v.visit_id) as visit_count
        FROM sales_mgr.territories t
        LEFT JOIN sales_mgr.visit_log v ON v.territory_id=t.territory_id
          AND v.visit_date >= NOW()-INTERVAL '8 weeks'
          AND (:h IS NULL OR v.hunter_id=:h)
        WHERE (:ter IS NULL OR t.territory_id=:ter)
        GROUP BY t.territory_id, t.name, DATE_TRUNC('week',v.visit_date)
        ORDER BY t.name, DATE_TRUNC('week',v.visit_date)
    """, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/territories/workload")
def territories_workload(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                         hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                         db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.territory_id, t.name,
          COALESCE(ph.load_pct,0) as primary_load,
          COALESCE(sh.load_pct,0) as secondary_load
        FROM sales_mgr.territories t
        LEFT JOIN sales_mgr.hunters ph ON ph.hunter_id=t.primary_hunter
        LEFT JOIN sales_mgr.hunters sh ON sh.hunter_id=t.secondary_hunter
        WHERE (:ter IS NULL OR t.territory_id=:ter) ORDER BY t.name
    """, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/territories/trend")
def territories_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                      hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                      db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(so.order_date,'YYYY-MM') as month,
          so.territory_id, t.name,
          COALESCE(SUM(so.total_amount),0) as revenue
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.territories t ON t.territory_id=so.territory_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
          AND (:ter IS NULL OR so.territory_id=:ter)
        GROUP BY month, so.territory_id, t.name ORDER BY month, t.name
    """, f=from_date, t=to_date, ter=territory_id)
    return [dict(r) for r in rows]

# ── Leads ──────────────────────────────────────────────────────
@router.get("/leads/summary")
def leads_summary(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COUNT(*) FILTER (WHERE stage NOT IN ('CONVERTED','LOST')) as active_count,
          COUNT(*) FILTER (WHERE stage='UNASSIGNED' OR assigned_hunter_id IS NULL) as unassigned_count,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as converted_count,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')
            /NULLIF(COUNT(*),0),1) as conversion_rate,
          COALESCE(AVG(EXTRACT(DAY FROM NOW()-created_at)),0)::int as avg_age_days
        FROM party_master
        WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
    """, h=hunter_id, ter=territory_id)
    return r or {}

@router.get("/leads/funnel")
def leads_funnel(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                 hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT stage, COUNT(*) as count FROM party_master
        WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
          AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY stage ORDER BY count DESC
    """, h=hunter_id, ter=territory_id)
    result = [dict(r) for r in rows]
    total = sum(r['count'] for r in result) or 1
    for i, r in enumerate(result):
        prev = result[i-1]['count'] if i > 0 else r['count']
        r['drop_pct'] = round((prev - r['count'])/prev*100, 1) if i > 0 else 0
    return result

@router.get("/leads/aging")
def leads_aging(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT stage,
          COUNT(*) FILTER (WHERE NOW()-created_at < INTERVAL '7 days') as bucket_0_7,
          COUNT(*) FILTER (WHERE NOW()-created_at BETWEEN INTERVAL '7 days' AND INTERVAL '30 days') as bucket_7_30,
          COUNT(*) FILTER (WHERE NOW()-created_at BETWEEN INTERVAL '30 days' AND INTERVAL '60 days') as bucket_30_60,
          COUNT(*) FILTER (WHERE NOW()-created_at > INTERVAL '60 days') as bucket_60_plus
        FROM party_master WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY stage ORDER BY stage
    """, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/leads/by-source")
def leads_by_source(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(source,'UNKNOWN') as source, COUNT(*) as count,
          ROUND(100.0*COUNT(*) FILTER (WHERE stage='CONVERTED')/NULLIF(COUNT(*),0),1) as conversion_rate
        FROM party_master WHERE party_type='LEAD'
          AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY source ORDER BY count DESC
    """, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/leads/trend")
def leads_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(DATE_TRUNC('week',created_at),'YYYY-MM-DD') as week,
          COUNT(*) as new_count,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as converted_count
        FROM party_master WHERE party_type='LEAD'
          AND created_at::date BETWEEN :f AND :t
          AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY week ORDER BY week
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/leads/stalled")
def leads_stalled(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT p.party_id, p.party_name, h.name as hunter_name, p.stage,
          COALESCE(EXTRACT(DAY FROM NOW()-MAX(v.visit_date))::int,
                   EXTRACT(DAY FROM NOW()-p.last_activity_at)::int, 999) as days_inactive,
          MAX(v.next_followup_date)::text as next_followup_date
        FROM party_master p
        LEFT JOIN sales_mgr.visit_log v ON v.party_id=p.party_id
        LEFT JOIN sales_mgr.hunters h ON h.hunter_id=p.assigned_hunter_id
        WHERE p.party_type='LEAD' AND p.stage NOT IN ('CONVERTED','LOST')
          AND (:h IS NULL OR p.assigned_hunter_id=:h)
          AND (:ter IS NULL OR p.territory_id=:ter)
        GROUP BY p.party_id, p.party_name, h.name, p.stage, p.last_activity_at
        HAVING MAX(v.visit_date) < NOW()-INTERVAL '14 days' OR MAX(v.visit_date) IS NULL
        ORDER BY days_inactive DESC NULLS LAST LIMIT 50
    """, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════
# BUSINESS OVERVIEW TAB - NEW ENDPOINTS
# ═══════════════════════════════════════════════════════════════

@router.get("/business/kpis")
def business_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as total_revenue,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.status='APPROVED') as total_orders,
          COALESCE(AVG(p.margin_pct),0) as avg_margin,
          COUNT(DISTINCT so.so_id) FILTER (WHERE so.status IN ('PENDING_APPROVAL','SUBMITTED')) as pending_approvals
        FROM sales_mgr.sales_order so
        LEFT JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        LEFT JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return r or {}

@router.get("/business/revenue-trend")
def business_revenue_trend(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                           hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                           db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT order_date::text as date, COALESCE(SUM(total_amount),0) as revenue
        FROM sales_mgr.sales_order
        WHERE order_date BETWEEN :f AND :t AND status='APPROVED'
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY order_date ORDER BY order_date
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/business/order-pipeline")
def business_order_pipeline(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                            hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                            db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT status, COUNT(*) as count
        FROM sales_mgr.sales_order
        WHERE order_date BETWEEN :f AND :t
          AND (:h IS NULL OR hunter_id=:h) AND (:ter IS NULL OR territory_id=:ter)
        GROUP BY status ORDER BY count DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/business/top-performers")
def business_top_performers(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                            hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                            db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT h.hunter_id, h.name as hunter_name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as revenue
        FROM sales_mgr.hunters h
        LEFT JOIN sales_mgr.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        WHERE (:h IS NULL OR h.hunter_id=:h)
        GROUP BY h.hunter_id, h.name ORDER BY revenue DESC LIMIT 10
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/business/approval-bottlenecks")
def business_approval_bottlenecks(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT so.so_id, pm.party_name as customer_name, h.name as hunter_name,
          so.total_amount, so.status,
          GREATEST(0, COALESCE(EXTRACT(DAY FROM NOW()-COALESCE(so.submitted_at::timestamp, so.order_date::timestamp))::int, 0)) as days_pending
        FROM sales_mgr.sales_order so
        JOIN party_master pm ON pm.party_id=so.party_id
        JOIN sales_mgr.hunters h ON h.hunter_id=so.hunter_id
        WHERE so.status IN ('PENDING_APPROVAL','SUBMITTED')
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
        ORDER BY days_pending DESC LIMIT 20
    """, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/business/revenue-by-territory")
def business_revenue_by_territory(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.territory_id, t.name as territory_name,
          COALESCE(SUM(so.total_amount),0) as revenue
        FROM sales_mgr.territories t
        LEFT JOIN sales_mgr.sales_order so ON so.territory_id=t.territory_id
          AND so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        WHERE (:ter IS NULL OR t.territory_id=:ter)
        GROUP BY t.territory_id, t.name ORDER BY revenue DESC
    """, f=from_date, t=to_date, ter=territory_id)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════
# FINANCIAL PERFORMANCE TAB - NEW ENDPOINTS
# ═══════════════════════════════════════════════════════════════

@router.get("/financial/margin-analysis")
def financial_margin_analysis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                               hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                               db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(NULLIF(pm.customer_type,''),'Unclassified') as category,
          COALESCE(AVG(COALESCE(p.margin_pct, 0)),0) as avg_margin
        FROM sales_mgr.sales_order so
        JOIN party_master pm ON pm.party_id=so.party_id
        LEFT JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        LEFT JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h) AND (:ter IS NULL OR so.territory_id=:ter)
        GROUP BY pm.customer_type ORDER BY avg_margin DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/financial/discount-impact")
def financial_discount_impact(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT order_date::text as date,
          COALESCE(SUM((p.selling_price_per_unit - p.final_amount/NULLIF(p.quantity,0))*p.quantity),0) as discount_amount,
          CASE WHEN SUM(p.selling_price_per_unit*p.quantity) > 0
            THEN (SUM((p.selling_price_per_unit - p.final_amount/NULLIF(p.quantity,0))*p.quantity) / SUM(p.selling_price_per_unit*p.quantity))*100
            ELSE 0 END as discount_pct
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
          AND (:h IS NULL OR so.hunter_id=:h)
        GROUP BY order_date ORDER BY order_date
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

# ═══════════════════════════════════════════════════════════════
# SALES TEAM PERFORMANCE TAB - NEW ENDPOINTS
# ═══════════════════════════════════════════════════════════════

@router.get("/sales-team/kpis")
def sales_team_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                    hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                    db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        WITH active_hunters AS (
          SELECT hunter_id, COALESCE(capacity,0) as capacity, COALESCE(cur_leads,0) as cur_leads
          FROM sales_mgr.hunters
          WHERE (:h IS NULL OR hunter_id=:h)
        )
        SELECT COUNT(*) as active_hunters,
          COALESCE(SUM(capacity),0) as total_capacity,
          COALESCE(SUM(cur_leads),0) as active_leads,
          COALESCE((SELECT COUNT(*) FROM party_master pm JOIN active_hunters ah ON ah.hunter_id=pm.assigned_hunter_id WHERE pm.party_type='LEAD'),0) as total_leads,
          COALESCE((SELECT COUNT(*) FROM party_master pm JOIN active_hunters ah ON ah.hunter_id=pm.assigned_hunter_id WHERE pm.party_type='LEAD' AND pm.stage='CONVERTED'),0) as converted_leads,
          COALESCE((SELECT COUNT(*) FROM sales_mgr.visit_log v JOIN active_hunters ah ON ah.hunter_id=v.hunter_id WHERE v.visit_date BETWEEN :f AND :t),0) as total_visits
        FROM active_hunters
    """, f=from_date, t=to_date, h=hunter_id)
    return r or {}

@router.get("/sales-team/hunter-rankings")
def sales_team_hunter_rankings(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT h.hunter_id, h.name as hunter_name,
          COALESCE(SUM(so.total_amount) FILTER (WHERE so.status='APPROVED'),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count,
          COUNT(DISTINCT v.visit_id) as visit_count,
          ROUND(100.0*COUNT(pm.party_id) FILTER (WHERE pm.stage='CONVERTED')
            /NULLIF(COUNT(pm.party_id) FILTER (WHERE pm.party_type='LEAD'),0),1) as conversion_rate,
          h.cur_leads as active_leads,
          h.capacity
        FROM sales_mgr.hunters h
        LEFT JOIN sales_mgr.sales_order so ON so.hunter_id=h.hunter_id AND so.order_date BETWEEN :f AND :t
        LEFT JOIN sales_mgr.visit_log v ON v.hunter_id=h.hunter_id AND v.visit_date BETWEEN :f AND :t
        LEFT JOIN party_master pm ON pm.assigned_hunter_id=h.hunter_id
        WHERE (:h IS NULL OR h.hunter_id=:h)
        GROUP BY h.hunter_id, h.name, h.cur_leads, h.capacity
        ORDER BY revenue DESC
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/sales-team/hunter-workload")
def sales_team_hunter_workload(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT hunter_id, name as hunter_name,
          COALESCE(cur_leads,0) as active_leads,
          COALESCE(capacity,0) as capacity
        FROM sales_mgr.hunters
        WHERE status=true AND (:h IS NULL OR hunter_id=:h)
        ORDER BY load_pct DESC
    """, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/sales-team/activity-metrics")
def sales_team_activity_metrics(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                 hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT order_date::text as date,
          COUNT(DISTINCT v.visit_id) as visits,
          COUNT(DISTINCT so.so_id) as orders
        FROM sales_mgr.sales_order so
        LEFT JOIN sales_mgr.visit_log v ON v.visit_date=so.order_date
          AND (:h IS NULL OR v.hunter_id=:h)
        WHERE so.order_date BETWEEN :f AND :t
          AND (:h IS NULL OR so.hunter_id=:h)
        GROUP BY order_date ORDER BY order_date
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]

@router.get("/sales-team/conversion-funnel")
def sales_team_conversion_funnel(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT stage, COUNT(*) as count
        FROM party_master
        WHERE party_type='LEAD' AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY stage ORDER BY count DESC
    """, h=hunter_id)
    result = [dict(r) for r in rows]
    total = sum(r['count'] for r in result) or 1
    for i, r in enumerate(result):
        r['conversion_rate'] = round((r['count'] / total) * 100, 1)
    return result

@router.get("/sales-team/territory-coverage")
def sales_team_territory_coverage(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                   hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                   db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT t.territory_id, t.name as territory_name,
          COUNT(DISTINCT v.visit_id) as visit_count,
          COALESCE(EXTRACT(DAY FROM NOW()-MAX(v.visit_date))::int, 999) as days_since_last_visit
        FROM sales_mgr.territories t
        LEFT JOIN sales_mgr.visit_log v ON v.territory_id=t.territory_id
          AND v.visit_date BETWEEN :f AND :t
          AND (:h IS NULL OR v.hunter_id=:h)
        WHERE (:ter IS NULL OR t.territory_id=:ter)
        GROUP BY t.territory_id, t.name
        ORDER BY visit_count DESC
    """, f=from_date, t=to_date, h=hunter_id, ter=territory_id)
    return [dict(r) for r in rows]

@router.get("/sales-team/lead-velocity")
def sales_team_lead_velocity(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                              hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                              db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(DATE_TRUNC('week',created_at),'YYYY-MM-DD') as date,
          COUNT(*) as leads_created,
          COUNT(*) FILTER (WHERE stage='CONVERTED') as leads_converted,
          COALESCE(AVG(EXTRACT(DAY FROM updated_at-created_at)) FILTER (WHERE stage='CONVERTED'),0)::int as avg_conversion_days
        FROM party_master
        WHERE party_type='LEAD' AND created_at::date BETWEEN :f AND :t
          AND (:h IS NULL OR assigned_hunter_id=:h)
        GROUP BY DATE_TRUNC('week',created_at) ORDER BY date
    """, f=from_date, t=to_date, h=hunter_id)
    return [dict(r) for r in rows]


# ═══════════════════════════════════════════════════════════════
# INVENTORY & OPERATIONS TAB - NEW ENDPOINTS
# ═══════════════════════════════════════════════════════════════

@router.get("/inventory/kpis")
def inventory_kpis(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                   hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                   db: Session = Depends(get_db), user=Depends(get_current_user)):
    r = row(db, user, """
        SELECT COALESCE(SUM(fg.quantity_available * fg.unit_cost),0) as total_inventory_value,
          COUNT(DISTINCT fg.variant_sku) as total_skus,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available < 5) as low_stock_count,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available = 0) as out_of_stock_count
        FROM finished_goods_inventory fg
        WHERE fg.status='AVAILABLE'
    """)
    slow = row(db, user, """
        SELECT COUNT(DISTINCT pm.product_id) as slow_moving_count
        FROM product_master pm
        WHERE pm.is_active=true AND NOT EXISTS (
          SELECT 1 FROM sales_mgr.sales_order_line sol
          JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id
          WHERE sol.product_id=pm.product_id AND so.order_date > NOW()-INTERVAL '90 days')
    """)
    if r:
        r['slow_moving_count'] = slow.get('slow_moving_count', 0)
    return r or {}

@router.get("/inventory/stock-availability")
def inventory_stock_availability(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                  hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                  db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(pm.category,'UNKNOWN') as category,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available >= 10) as in_stock,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available BETWEEN 1 AND 9) as low_stock,
          COUNT(DISTINCT fg.variant_sku) FILTER (WHERE fg.quantity_available = 0) as out_of_stock
        FROM product_master pm
        LEFT JOIN finished_goods_inventory fg ON fg.product_id=pm.product_id
        GROUP BY pm.category ORDER BY category
    """)
    return [dict(r) for r in rows]

@router.get("/inventory/turnover")
def inventory_turnover(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                       hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                       db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT COALESCE(pm.category,'UNKNOWN') as category,
          COALESCE(AVG(EXTRACT(DAY FROM NOW()-so.order_date)),90)::int as turnover_days
        FROM product_master pm
        LEFT JOIN sales_mgr.sales_order_line sol ON sol.product_id=pm.product_id
        LEFT JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id AND so.status='APPROVED'
        WHERE so.order_date >= NOW()-INTERVAL '180 days'
        GROUP BY pm.category ORDER BY turnover_days
    """)
    return [dict(r) for r in rows]

@router.get("/inventory/slow-moving")
def inventory_slow_moving(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT pm.product_id, pm.product_name, pm.category,
          COALESCE(fg.quantity_available,0) as stock_qty,
          COALESCE(fg.unit_cost,0) as unit_cost,
          COALESCE(EXTRACT(DAY FROM NOW()-MAX(so.order_date))::int, 999) as days_since_sale
        FROM product_master pm
        LEFT JOIN finished_goods_inventory fg ON fg.product_id=pm.product_id
        LEFT JOIN sales_mgr.sales_order_line sol ON sol.product_id=pm.product_id
        LEFT JOIN sales_mgr.sales_order so ON so.so_id=sol.so_id AND so.status='APPROVED'
        WHERE pm.is_active=true
        GROUP BY pm.product_id, pm.product_name, pm.category, fg.quantity_available, fg.unit_cost
        HAVING MAX(so.order_date) < NOW()-INTERVAL '90 days' OR MAX(so.order_date) IS NULL
        ORDER BY days_since_sale DESC LIMIT 30
    """)
    return [dict(r) for r in rows]

@router.get("/inventory/manufacturing-lead-time")
def inventory_manufacturing_lead_time(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                      hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                      db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT TO_CHAR(fg.received_date,'YYYY-MM-DD') as date,
          COALESCE(AVG(EXTRACT(DAY FROM fg.received_date-po.order_date)),15)::int as avg_lead_time,
          15 as target_lead_time
        FROM finished_goods_inventory fg
        LEFT JOIN purchase_order po ON po.po_id=fg.source_po_id
        WHERE fg.received_date BETWEEN :f AND :t
        GROUP BY fg.received_date ORDER BY fg.received_date
    """, f=from_date, t=to_date)
    return [dict(r) for r in rows]

@router.get("/inventory/vendor-performance")
def inventory_vendor_performance(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                                 hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                                 db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT v.vendor_name,
          ROUND(100.0*COUNT(*) FILTER (WHERE fg.received_date <= po.expected_delivery_date)
            /NULLIF(COUNT(*),0),1) as on_time_rate
        FROM finished_goods_inventory fg
        JOIN purchase_order po ON po.po_id=fg.source_po_id
        JOIN vendor_master v ON v.vendor_id=po.vendor_id
        WHERE fg.received_date BETWEEN :f AND :t
        GROUP BY v.vendor_name
        ORDER BY on_time_rate DESC LIMIT 10
    """, f=from_date, t=to_date)
    return [dict(r) for r in rows]

@router.get("/inventory/product-mix")
def inventory_product_mix(from_date: str = Query("2000-01-01"), to_date: str = Query("2099-12-31"),
                          hunter_id: Optional[str] = None, territory_id: Optional[str] = None,
                          db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = q(db, user, """
        SELECT CASE
            WHEN p.diamond_amount_per_unit > p.gold_amount_per_unit THEN 'Diamond Heavy'
            WHEN p.gold_amount_per_unit > p.diamond_amount_per_unit THEN 'Gold Heavy'
            ELSE 'Balanced'
          END as product_type,
          COALESCE(SUM(p.line_total),0) as revenue,
          COUNT(DISTINCT so.so_id) as order_count
        FROM sales_mgr.sales_order so
        JOIN sales_mgr.sales_order_line sol ON sol.so_id=so.so_id
        JOIN sales_mgr.sales_order_line_pricing p ON p.sol_id=sol.sol_id
        WHERE so.order_date BETWEEN :f AND :t AND so.status='APPROVED'
        GROUP BY product_type ORDER BY revenue DESC
    """, f=from_date, t=to_date)
    return [dict(r) for r in rows]
