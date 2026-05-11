import re
import sys

filepath = 'app/stakc_loic_manager/api/v1/analytics.py'
with open(filepath, 'r', encoding='utf-8') as f:
    c = f.read()

# 1. Replace the Depends to bind 'user'
c = c.replace('_=Depends(get_current_user)', 'user=Depends(get_current_user)')

# 2. Update q() and row() signatures to accept user
c = c.replace('def q(db, sql, **kw):', 'def q(db, sql, user=None, **kw):')
c = c.replace('def row(db, sql, **kw):', 'def row(db, sql, user=None, **kw):')

# 3. Add the injection logic inside q() and row()
# We'll find where q() executes the query and wrap the sql modification
injection_logic = """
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
            sql = re.sub(r'FROM sales_mgr.hunters\s+([a-zA-Z0-9_]+)?\s*WHERE\s+',
                         r'FROM sales_mgr.hunters \g<1> WHERE \g<1>.region=:reg AND ', sql)
                         
            # Filter territories dropdown
            if 'SELECT territory_id, name FROM sales_mgr.territories' in sql:
                 sql = sql.replace('WHERE', 'WHERE region=:reg AND').replace('ORDER BY', 'WHERE region=:reg ORDER BY')
            # Filter hunters dropdown
            if 'FROM sales_mgr.hunters WHERE status = true' in sql:
                 sql = sql.replace('WHERE status = true', 'WHERE status = true AND region=:reg')

"""

# Inject into q()
q_old = '    return db.execute(text(sql), kw).mappings().all()'
q_new = injection_logic + '\n' + q_old
c = c.replace(q_old, q_new)

# Inject into row()
row_old = '    r = db.execute(text(sql), kw).mappings().first()'
row_new = injection_logic + '\n' + row_old
c = c.replace(row_old, row_new)

# 4. Now, we must update all CALLS to q() and row() in the endpoints to pass user=user.
# We will use regex to find: `q(db, ` and replace with `q(db, sql=`, wait no: `q(db, sql="..."` 
# Actually, the calls look like `q(db, """..."""...)`
# Let's just do a regex replace: `q(db, ` -> `q(db, user, ` ONLY if it's inside a route!
# The easiest way:
c = re.sub(r'\bq\(db,\s*', 'q(db, user, ', c)
c = re.sub(r'\brow\(db,\s*', 'row(db, user, ', c)

# But wait, in the definition `def q(db, user, sql, user=None, **kw):` it will get messed up!
# Let's fix the definitions back:
c = c.replace('def q(db, user, sql, user=None, **kw):', 'def q(db, sql, user=None, **kw):')
c = c.replace('def row(db, user, sql, user=None, **kw):', 'def row(db, sql, user=None, **kw):')

with open('app/stakc_loic_manager/api/v1/analytics_rewritten.py', 'w', encoding='utf-8') as f:
    f.write(c)

print('Rewrite complete. See analytics_rewritten.py')
