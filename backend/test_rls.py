import re

def insert_region_filter(match):
    alias = match.group(1)
    rest = match.group(2)
    prefix = f"{alias}." if alias else ""
    return f"FROM sales_mgr.hunters {alias or ''}{rest} WHERE {prefix}region=:reg AND "

sql4 = "SELECT hunter_id, name FROM sales_mgr.hunters WHERE status = true ORDER BY name"

new_sql4 = re.sub(r'FROM sales_mgr\.hunters(?:\s+(?!WHERE\b)([a-zA-Z0-9_]+))?(.*?)\s+WHERE\s+',
                 insert_region_filter, sql4, flags=re.DOTALL | re.IGNORECASE)

print("SQL4:", new_sql4)




