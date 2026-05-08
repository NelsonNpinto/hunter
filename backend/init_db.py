#!/usr/bin/env python3
"""
Database initialization script
Creates all tables based on the SQLAlchemy models
"""

from app.huter_app.core.database import engine, Base
# from app.huter_app.models.customer_master import CustomerMaster
# from app.huter_app.models.users import User, Manager, Hunter
from app.huter_app.models.product_cart import  ProductCartSnapshot
# from app.huter_app.models.sales_order_model import (
#     SalesOrder,
#     SalesOrderLine,
#     SalesOrderLineDiamond,
#     SalesOrderLineGold,
#     SalesOrderLinePricing,
#     SalesOrderPayments,
# )

def create_tables():
    """Create all database tables"""
    print("Creating database tables...")
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    print("Database tables created successfully!")
    
    # List created tables
    print("\nCreated tables:")
    for table_name in Base.metadata.tables.keys():
        print(f"  - {table_name}")

if __name__ == "__main__":
    create_tables()
