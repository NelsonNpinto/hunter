import re
from app.stakc_loic_manager.api.v1.analytics import apply_rls

class MockUser:
    user_type = 'MANAGER'
    linked_entity_id = 'MGR-001'

class MockManager:
    region = 'West'

class MockQuery:
    def filter(self, *args): return self
    def first(self): return MockManager()

class MockDB:
    def query(self, *args): return MockQuery()

db = MockDB()

def test_all_queries():
    import ast
    with open('app/stakc_loic_manager/api/v1/analytics.py', 'r') as f:
        tree = ast.parse(f.read())
        
    queries = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and getattr(node.func, 'id', '') in ('q', 'row'):
            for arg in node.args:
                if isinstance(arg, ast.Constant) and isinstance(arg.value, str):
                    if 'sales_mgr.hunters' in arg.value or 'hunter_id' in arg.value:
                        queries.append(arg.value)
                        
    _ = MockUser()
    for i, q in enumerate(queries):
        sql, _kw = apply_rls(q, {'f':'2000', 't':'2099', 'h':None, 'ter':None}, db)
        print(f"--- Query {i+1} ---")
        print("ORIGINAL:")
        print(q.strip())
        print("MODIFIED:")
        print(sql.strip())
        print()

test_all_queries()
