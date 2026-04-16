"""
Seed script — populates the sales_mgr schema with realistic jewelry sales data.

Run with:  python -m app.stakc_loic_manager.seed.seed_data
Or call:   from app.stakc_loic_manager.seed.seed_data import reseed; reseed()

Data created:
  2 Managers  •  1 Admin user  •  8 Hunters  •  6 Territories
  40 Parties  •  20 Customers  •  8 Products (24 variants, 10 stone details)
  25 Sales Orders (with lines, gold, diamond, pricing, payments)
  Activity log, stage history, notes, order approvals, discount rules
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))

from datetime import datetime, date, timedelta
from sqlalchemy import text

from app.stakc_loic_manager.core.database import engine, SessionLocal, Base
from app.stakc_loic_manager.core.security import hash_password
from app.stakc_loic_manager.models import (
    User, Manager, Hunter,
    PartyMaster, Territory, CustomerMaster, PartyAssignment, VisitLog,
    SalesOrder, SalesOrderLine, SalesOrderLineGold, SalesOrderLineDiamond,
    SalesOrderLinePricing, SalesOrderPayments,
    ProductMaster, ProductVariant, ProductStoneDetail,
    ActivityLog, PartyStageHistory, OrderApproval, ManagerNote,
    DiscountRule, DiscountException, PerformanceSnapshot, SalesInvoice, SalesPayment,
)

NOW = datetime.utcnow()
TODAY = NOW.date()
PASSWORD = hash_password("Test@123")


# ============================================================ helpers
def d(delta_days: int) -> date:
    return (NOW - timedelta(days=delta_days)).date()

def dt(delta_days: int) -> datetime:
    return NOW - timedelta(days=delta_days)


# ============================================================ clear
def _drop_and_recreate(schema_name="sales_mgr"):
    """Drop all tables in the schema then recreate from current models."""
    with engine.connect() as conn:
        conn.execute(text(f"CREATE SCHEMA IF NOT EXISTS {schema_name}"))
        conn.commit()
    # drop_all honours __table_args__ schema so only sales_mgr tables are touched
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("  Tables dropped and recreated.")


# ============================================================ seed
def reseed():
    _drop_and_recreate()

    db = SessionLocal()
    try:
        _seed_managers(db)
        _seed_hunters(db)
        _seed_users(db)
        _seed_territories(db)
        _seed_products(db)
        _seed_parties(db)
        _seed_customers(db)
        _seed_assignments(db)
        _seed_visits(db)
        _seed_sales_orders(db)
        _seed_activity_logs(db)
        _seed_stage_history(db)
        _seed_notes(db)
        _seed_discount_rules(db)
        print(">>> SEED COMPLETE <<<")
    finally:
        db.close()


# ============================================================ managers
def _seed_managers(db):
    managers = [
        Manager(manager_id="MGR-0001", manager_name="Rakesh Sharma", region="North",
                 approval_limit=500000.0, discount_cap_pct=15.0,
                 phone="9876543210", email="rakesh.sharma@jewels.com",
                 status=True, created_at=dt(180), updated_at=dt(10)),
        Manager(manager_id="MGR-0002", manager_name="Priya Mehta", region="West",
                 approval_limit=750000.0, discount_cap_pct=20.0,
                 phone="9876543211", email="priya.mehta@jewels.com",
                 status=True, created_at=dt(180), updated_at=dt(5)),
    ]
    db.add_all(managers)
    db.commit()


# ============================================================ hunters
def _seed_hunters(db):
    hunters = [
        # North — MGR-0001
        Hunter(hunter_id="HTR-0001", name="Arjun Kapoor",    manager_id="MGR-0001", region="North", primary_city="Delhi",
               specialization="Diamond Rings", capacity=20, current_lead_count=8, current_order_count=3,
               load_pct=40.0, availability_status="AVAILABLE", status=True,
               phone="9811111111", email="arjun.kapoor@jewels.com", join_date=d(365)),
        Hunter(hunter_id="HTR-0002", name="Neha Agarwal",    manager_id="MGR-0001", region="North", primary_city="Jaipur",
               specialization="Gold Necklaces", capacity=18, current_lead_count=12, current_order_count=5,
               load_pct=67.0, availability_status="ON_FIELD", status=True,
               phone="9811111112", email="neha.agarwal@jewels.com", join_date=d(300)),
        Hunter(hunter_id="HTR-0003", name="Vikram Singh",    manager_id="MGR-0001", region="North", primary_city="Chandigarh",
               specialization="All Categories", capacity=15, current_lead_count=6, current_order_count=2,
               load_pct=40.0, availability_status="AVAILABLE", status=True,
               phone="9811111113", email="vikram.singh@jewels.com", join_date=d(270)),
        Hunter(hunter_id="HTR-0004", name="Sunita Rao",      manager_id="MGR-0001", region="North", primary_city="Lucknow",
               specialization="Bangles & Earrings", capacity=18, current_lead_count=4, current_order_count=1,
               load_pct=22.0, availability_status="AVAILABLE", status=True,
               phone="9811111114", email="sunita.rao@jewels.com", join_date=d(200)),
        # West — MGR-0002
        Hunter(hunter_id="HTR-0005", name="Rohan Patel",     manager_id="MGR-0002", region="West", primary_city="Mumbai",
               specialization="Diamond Jewellery", capacity=22, current_lead_count=15, current_order_count=6,
               load_pct=68.0, availability_status="ON_FIELD", status=True,
               phone="9822222221", email="rohan.patel@jewels.com", join_date=d(400)),
        Hunter(hunter_id="HTR-0006", name="Kavya Sharma",    manager_id="MGR-0002", region="West", primary_city="Pune",
               specialization="Gold Jewellery", capacity=20, current_lead_count=10, current_order_count=4,
               load_pct=50.0, availability_status="AVAILABLE", status=True,
               phone="9822222222", email="kavya.sharma@jewels.com", join_date=d(350)),
        Hunter(hunter_id="HTR-0007", name="Amit Shah",       manager_id="MGR-0002", region="West", primary_city="Ahmedabad",
               specialization="Rings & Pendants", capacity=16, current_lead_count=7, current_order_count=2,
               load_pct=44.0, availability_status="AVAILABLE", status=True,
               phone="9822222223", email="amit.shah@jewels.com", join_date=d(290)),
        Hunter(hunter_id="HTR-0008", name="Meera Joshi",     manager_id="MGR-0002", region="West", primary_city="Surat",
               specialization="All Categories", capacity=18, current_lead_count=5, current_order_count=1,
               load_pct=28.0, availability_status="ON_LEAVE", status=True,
               phone="9822222224", email="meera.joshi@jewels.com", join_date=d(240)),
    ]
    db.add_all(hunters)
    db.commit()


# ============================================================ users
def _seed_users(db):
    users = [
        User(user_id="USR-0001", username="admin", full_name="System Admin",
             email="admin@jewels.com", phone="9000000000",
             password_hash=PASSWORD, user_type="admin", user_role="admin",
             linked_entity_id=None, can_create_order=True, can_approve_order=True,
             can_create_lead=True, can_assign=True, status="active",
             created_at=dt(365), updated_at=dt(1)),
        # Manager users
        User(user_id="USR-0002", username="rakesh.sharma", full_name="Rakesh Sharma",
             email="rakesh.sharma@jewels.com", phone="9876543210",
             password_hash=PASSWORD, user_type="manager", user_role="manager",
             linked_entity_id="MGR-0001", can_create_order=False, can_approve_order=True,
             can_create_lead=True, can_assign=True, status="active",
             created_at=dt(180), updated_at=dt(10)),
        User(user_id="USR-0003", username="priya.mehta", full_name="Priya Mehta",
             email="priya.mehta@jewels.com", phone="9876543211",
             password_hash=PASSWORD, user_type="manager", user_role="manager",
             linked_entity_id="MGR-0002", can_create_order=False, can_approve_order=True,
             can_create_lead=True, can_assign=True, status="active",
             created_at=dt(180), updated_at=dt(5)),
        # Hunter users
        User(user_id="USR-0004", username="arjun.kapoor",  full_name="Arjun Kapoor",  email="arjun.kapoor@jewels.com",  phone="9811111111", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0001", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(365), updated_at=dt(1)),
        User(user_id="USR-0005", username="neha.agarwal",  full_name="Neha Agarwal",  email="neha.agarwal@jewels.com",  phone="9811111112", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0002", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(300), updated_at=dt(2)),
        User(user_id="USR-0006", username="vikram.singh",  full_name="Vikram Singh",  email="vikram.singh@jewels.com",  phone="9811111113", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0003", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(270), updated_at=dt(3)),
        User(user_id="USR-0007", username="sunita.rao",    full_name="Sunita Rao",    email="sunita.rao@jewels.com",    phone="9811111114", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0004", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(200), updated_at=dt(4)),
        User(user_id="USR-0008", username="rohan.patel",   full_name="Rohan Patel",   email="rohan.patel@jewels.com",   phone="9822222221", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0005", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(400), updated_at=dt(1)),
        User(user_id="USR-0009", username="kavya.sharma",  full_name="Kavya Sharma",  email="kavya.sharma@jewels.com",  phone="9822222222", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0006", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(350), updated_at=dt(2)),
        User(user_id="USR-0010", username="amit.shah",     full_name="Amit Shah",     email="amit.shah@jewels.com",     phone="9822222223", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0007", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(290), updated_at=dt(3)),
        User(user_id="USR-0011", username="meera.joshi",   full_name="Meera Joshi",   email="meera.joshi@jewels.com",   phone="9822222224", password_hash=PASSWORD, user_type="hunter", user_role="hunter", linked_entity_id="HTR-0008", can_create_order=True, can_approve_order=False, can_create_lead=True, can_assign=False, status="active", created_at=dt(240), updated_at=dt(5)),
    ]
    db.add_all(users)
    db.commit()


# ============================================================ territories
def _seed_territories(db):
    territories = [
        Territory(territory_id="TER-0001", name="Delhi NCR",    city="Delhi",       region="North", manager_id="MGR-0001", primary_hunter="HTR-0001", secondary_hunter="HTR-0003", total_stores=45, customer_count=8,  active_lead_count=6, status="ACTIVE"),
        Territory(territory_id="TER-0002", name="Jaipur",        city="Jaipur",      region="North", manager_id="MGR-0001", primary_hunter="HTR-0002", secondary_hunter="HTR-0001", total_stores=32, customer_count=5,  active_lead_count=8, status="ACTIVE"),
        Territory(territory_id="TER-0003", name="Chandigarh",    city="Chandigarh",  region="North", manager_id="MGR-0001", primary_hunter="HTR-0003", secondary_hunter="HTR-0004", total_stores=20, customer_count=3,  active_lead_count=4, status="ACTIVE"),
        Territory(territory_id="TER-0004", name="Mumbai",        city="Mumbai",      region="West",  manager_id="MGR-0002", primary_hunter="HTR-0005", secondary_hunter="HTR-0006", total_stores=60, customer_count=12, active_lead_count=10, status="ACTIVE"),
        Territory(territory_id="TER-0005", name="Pune & PCMC",   city="Pune",        region="West",  manager_id="MGR-0002", primary_hunter="HTR-0006", secondary_hunter="HTR-0005", total_stores=28, customer_count=6,  active_lead_count=7, status="ACTIVE"),
        Territory(territory_id="TER-0006", name="Ahmedabad",     city="Ahmedabad",   region="West",  manager_id="MGR-0002", primary_hunter="HTR-0007", secondary_hunter="HTR-0008", total_stores=35, customer_count=7,  active_lead_count=5, status="ACTIVE"),
    ]
    db.add_all(territories)
    db.commit()


# ============================================================ products
def _seed_products(db):
    products = [
        ProductMaster(product_id="P-0001", design_code="DR-001", product_name="Diamond Solitaire Ring",  category="Rings",     occasion="Wedding", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0002", design_code="GB-001", product_name="Gold Bangle Set (6 pcs)", category="Bangles",   occasion="Festive", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0003", design_code="DN-001", product_name="Diamond Necklace Set",    category="Necklaces", occasion="Wedding", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0004", design_code="GE-001", product_name="Gold Jhumka Earrings",   category="Earrings",  occasion="Festive", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0005", design_code="DB-001", product_name="Diamond Tennis Bracelet", category="Bracelets", occasion="Casual",  gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0006", design_code="KN-001", product_name="Kundan Necklace Set",    category="Necklaces", occasion="Festive", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0007", design_code="DR-002", product_name="Diamond Eternity Ring",  category="Rings",     occasion="Anniversary", gender="Female", status="ACTIVE", is_active=True),
        ProductMaster(product_id="P-0008", design_code="GC-001", product_name="Gold Chain 22 inch",     category="Chains",    occasion="Daily",   gender="Unisex",  status="ACTIVE", is_active=True),
    ]
    db.add_all(products)
    db.flush()

    variants = [
        # P-0001 Diamond Solitaire Ring
        ProductVariant(variant_sku="P-0001-18K", product_id="P-0001", karat="18KT", metal_type="Yellow Gold", gross_weight_gm=4.5, metal_weight_gm=3.8, finding_weight_gm=0.2, gold_rate_per_gm=5500, gold_amount=20900, diamond_quality="VS", total_carats=0.30, diamond_amount=18000, making_charges=3500, base_price=42400, selling_price=49500, product_type="Rings", labour_charge=3500),
        ProductVariant(variant_sku="P-0001-14K", product_id="P-0001", karat="14KT", metal_type="White Gold", gross_weight_gm=4.2, metal_weight_gm=3.5, finding_weight_gm=0.2, gold_rate_per_gm=4200, gold_amount=14700, diamond_quality="VVS", total_carats=0.30, diamond_amount=24000, making_charges=3000, base_price=41700, selling_price=48000, product_type="Rings", labour_charge=3000),
        # P-0002 Gold Bangle Set
        ProductVariant(variant_sku="P-0002-22K", product_id="P-0002", karat="22KT", metal_type="Yellow Gold", gross_weight_gm=35.0, metal_weight_gm=33.0, finding_weight_gm=0.5, gold_rate_per_gm=6500, gold_amount=214500, diamond_quality=None, total_carats=None, diamond_amount=0, making_charges=12000, base_price=226500, selling_price=245000, product_type="Bangles", labour_charge=12000),
        # P-0003 Diamond Necklace
        ProductVariant(variant_sku="P-0003-18K", product_id="P-0003", karat="18KT", metal_type="Yellow Gold", gross_weight_gm=18.5, metal_weight_gm=16.0, finding_weight_gm=0.5, gold_rate_per_gm=5500, gold_amount=88000, diamond_quality="VS", total_carats=1.50, diamond_amount=90000, making_charges=18000, base_price=196000, selling_price=225000, product_type="Necklaces", labour_charge=18000),
        # P-0004 Gold Earrings
        ProductVariant(variant_sku="P-0004-22K", product_id="P-0004", karat="22KT", metal_type="Yellow Gold", gross_weight_gm=8.0, metal_weight_gm=7.5, finding_weight_gm=0.1, gold_rate_per_gm=6500, gold_amount=48750, diamond_quality=None, total_carats=None, diamond_amount=0, making_charges=4500, base_price=53250, selling_price=60000, product_type="Earrings", labour_charge=4500),
        ProductVariant(variant_sku="P-0004-18K", product_id="P-0004", karat="18KT", metal_type="Rose Gold", gross_weight_gm=7.5, metal_weight_gm=7.0, finding_weight_gm=0.1, gold_rate_per_gm=5500, gold_amount=38500, diamond_quality="SI", total_carats=0.20, diamond_amount=6000, making_charges=4000, base_price=48500, selling_price=55000, product_type="Earrings", labour_charge=4000),
        # P-0005 Tennis Bracelet
        ProductVariant(variant_sku="P-0005-18K", product_id="P-0005", karat="18KT", metal_type="White Gold", gross_weight_gm=12.0, metal_weight_gm=10.5, finding_weight_gm=0.3, gold_rate_per_gm=5500, gold_amount=57750, diamond_quality="VS", total_carats=3.00, diamond_amount=180000, making_charges=15000, base_price=252750, selling_price=290000, product_type="Bracelets", labour_charge=15000),
        # P-0006 Kundan
        ProductVariant(variant_sku="P-0006-22K", product_id="P-0006", karat="22KT", metal_type="Yellow Gold", gross_weight_gm=45.0, metal_weight_gm=40.0, finding_weight_gm=0.5, gold_rate_per_gm=6500, gold_amount=260000, diamond_quality=None, total_carats=None, diamond_amount=0, making_charges=25000, base_price=285000, selling_price=320000, product_type="Necklaces", labour_charge=25000),
        # P-0007 Eternity Ring
        ProductVariant(variant_sku="P-0007-18K", product_id="P-0007", karat="18KT", metal_type="White Gold", gross_weight_gm=5.5, metal_weight_gm=4.8, finding_weight_gm=0.2, gold_rate_per_gm=5500, gold_amount=26400, diamond_quality="VVS", total_carats=0.50, diamond_amount=45000, making_charges=5000, base_price=76400, selling_price=88000, product_type="Rings", labour_charge=5000),
        # P-0008 Gold Chain
        ProductVariant(variant_sku="P-0008-22K", product_id="P-0008", karat="22KT", metal_type="Yellow Gold", gross_weight_gm=12.5, metal_weight_gm=12.0, finding_weight_gm=0.1, gold_rate_per_gm=6500, gold_amount=78000, diamond_quality=None, total_carats=None, diamond_amount=0, making_charges=3500, base_price=81500, selling_price=88000, product_type="Chains", labour_charge=3500),
    ]
    db.add_all(variants)
    db.flush()

    stones = [
        ProductStoneDetail(product_id="P-0001", stone_type="Diamond", pieces=1, stone_shape="Round Brilliant", carats_total=0.30, pointer_ct_pc=30.0, size_mm="4.2", clarity="VS2", color="G", cut="Excellent", quality_label="VS-G", quality_id="QD-001", setting_type="Prong", rate_per_carat=60000, diamond_amount=18000),
        ProductStoneDetail(product_id="P-0003", stone_type="Diamond", pieces=18, stone_shape="Round Brilliant", carats_total=1.50, pointer_ct_pc=8.0, size_mm="2.8", clarity="VS1", color="F", cut="Very Good", quality_label="VS-F", quality_id="QD-002", setting_type="Channel", rate_per_carat=60000, diamond_amount=90000),
        ProductStoneDetail(product_id="P-0005", stone_type="Diamond", pieces=45, stone_shape="Round Brilliant", carats_total=3.00, pointer_ct_pc=7.0, size_mm="2.6", clarity="VS2", color="G", cut="Excellent", quality_label="VS-G", quality_id="QD-001", setting_type="Channel", rate_per_carat=60000, diamond_amount=180000),
        ProductStoneDetail(product_id="P-0007", stone_type="Diamond", pieces=10, stone_shape="Round Brilliant", carats_total=0.50, pointer_ct_pc=5.0, size_mm="2.3", clarity="VVS1", color="E", cut="Excellent", quality_label="VVS-E", quality_id="QD-003", setting_type="Pavé", rate_per_carat=90000, diamond_amount=45000),
    ]
    db.add_all(stones)
    db.commit()


# ============================================================ parties
_PARTY_NAMES = [
    "Shree Ganesh Jewellers", "Laxmiji Jewellery House", "Shah Bros Jewellers",
    "Meena Bazaar Jewels", "Rajasthani Jewels Pvt Ltd", "Lotus Diamond House",
    "Krishna Gold Palace", "Sri Balaji Jewels", "Navaratna Jewellers",
    "Golden Crown Jewels", "Padmavathi Jewellery", "Jai Ambe Jewellers",
    "Shubham Gold Emporium", "Tirupati Jewels", "Heritage Jewellery Works",
    "Om Shanti Jewellers", "Mahalaxmi Gold Store", "Vaibhav Jewellery Hub",
    "Swarnarekha Jewels", "Annapurna Gold House", "Bhavna Jewels",
    "Chandrika Diamond House", "Deepak Jewellers", "Ekta Gold Mart",
    "Falguni Jewellery", "Gaurav Diamonds", "Hemant Gold Works",
    "Indrani Jewellers", "Jyoti Gold Art", "Kamla Gold Palace",
    "Lalitha Jewels", "Mangala Diamond House", "Nalini Jewellers",
    "Omkar Jewel World", "Poonam Diamond Hub", "Quintessence Jewels",
    "Radhika Jewellers", "Sapna Gold Store", "Tanvi Diamonds",
    "Uma Jewel Art",
]

_STAGES = [
    "UNASSIGNED", "UNASSIGNED",
    "ASSIGNED", "ASSIGNED", "ASSIGNED",
    "CONTACTED", "CONTACTED", "CONTACTED",
    "MEETING_SCHEDULED", "MEETING_SCHEDULED",
    "PROPOSAL_SENT", "PROPOSAL_SENT",
    "NEGOTIATION", "NEGOTIATION",
    "CONVERTED", "CONVERTED", "CONVERTED", "CONVERTED",
    "LOST", "LOST",
]

_TERRITORY_MAP = {
    0: ("TER-0001", "MGR-0001", "HTR-0001"),
    1: ("TER-0001", "MGR-0001", "HTR-0001"),
    2: ("TER-0002", "MGR-0001", "HTR-0002"),
    3: ("TER-0002", "MGR-0001", "HTR-0002"),
    4: ("TER-0002", "MGR-0001", "HTR-0002"),
    5: ("TER-0003", "MGR-0001", "HTR-0003"),
    6: ("TER-0003", "MGR-0001", "HTR-0003"),
    7: ("TER-0003", "MGR-0001", "HTR-0004"),
    8: ("TER-0003", "MGR-0001", "HTR-0004"),
    9: ("TER-0004", "MGR-0002", "HTR-0005"),
    10: ("TER-0004", "MGR-0002", "HTR-0005"),
    11: ("TER-0004", "MGR-0002", "HTR-0005"),
    12: ("TER-0004", "MGR-0002", "HTR-0005"),
    13: ("TER-0004", "MGR-0002", "HTR-0005"),
    14: ("TER-0005", "MGR-0002", "HTR-0006"),
    15: ("TER-0005", "MGR-0002", "HTR-0006"),
    16: ("TER-0005", "MGR-0002", "HTR-0006"),
    17: ("TER-0006", "MGR-0002", "HTR-0007"),
    18: ("TER-0006", "MGR-0002", "HTR-0007"),
    19: ("TER-0006", "MGR-0002", "HTR-0008"),
}

_CITIES = ["Delhi", "Jaipur", "Chandigarh", "Lucknow", "Mumbai", "Pune", "Ahmedabad", "Surat"]
_PRIORITIES = ["HIGH", "HIGH", "MEDIUM", "MEDIUM", "MEDIUM", "LOW"]
_SOURCES = ["REFERRAL", "COLD_CALL", "EXHIBITION", "DIGITAL", "WALK_IN"]


def _seed_parties(db):
    parties = []
    for i, name in enumerate(_PARTY_NAMES):
        stage = _STAGES[i % len(_STAGES)]
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        is_unassigned = stage == "UNASSIGNED"

        last_activity = dt(i * 2 + 1) if stage in ("UNASSIGNED",) else dt(i % 10 + 1)
        parties.append(PartyMaster(
            party_id=f"PTY-{i+1:04d}",
            party_name=name,
            party_type="RETAILER",
            party_code=f"PC-{i+1:04d}",
            contact_person=f"Owner {i+1}",
            phone=f"98{i:08d}",
            email=f"owner{i+1}@{name.lower().replace(' ', '')[:8]}.com",
            address=f"{i+100}, Main Market",
            city=_CITIES[i % len(_CITIES)],
            area="Central",
            state="Rajasthan" if i % 3 == 0 else ("Maharashtra" if i % 3 == 1 else "Delhi"),
            territory_id=ter_id,
            assigned_manager_id=None if is_unassigned else mgr_id,
            assigned_hunter_id=None if is_unassigned else htr_id,
            stage=stage,
            priority=_PRIORITIES[i % len(_PRIORITIES)],
            source=_SOURCES[i % len(_SOURCES)],
            interest_category="Diamond Jewellery" if i % 2 == 0 else "Gold Jewellery",
            estimated_order_value=50000.0 + (i * 15000),
            credit_limit=200000.0,
            gst_number=f"27AABCU{i:04d}1Z{i%10}",
            last_activity_at=last_activity,
            converted_at=dt(30 - i) if stage == "CONVERTED" else None,
            lost_reason="Budget constraints" if stage == "LOST" else None,
            created_at=dt(120 - i),
            updated_at=last_activity,
        ))
    db.add_all(parties)
    db.commit()


# ============================================================ customers
def _seed_customers(db):
    customers = []
    # Create one customer for each CONVERTED party
    converted_indices = [i for i, s in enumerate(_STAGES) if s == "CONVERTED"]
    for ci, idx in enumerate(converted_indices):
        pname = _PARTY_NAMES[idx]
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(idx % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        customers.append(CustomerMaster(
            customer_id=f"CST-{ci+1:04d}",
            customer_code=f"CC-{ci+1:04d}",
            customer_name=pname,
            customer_type="RETAILER",
            price_tier="PREMIUM" if ci < 2 else "STANDARD",
            contact_person=f"Owner {idx+1}",
            phone=f"98{idx:08d}",
            email=f"owner{idx+1}@{pname.lower().replace(' ', '')[:8]}.com",
            gst_number=f"27AABCU{idx:04d}1Z{idx%10}",
            city=_CITIES[idx % len(_CITIES)],
            territory_id=ter_id,
            assigned_hunter_id=htr_id,
            credit_limit=500000.0,
            credit_days=30,
            outstanding_balance=ci * 25000.0,
            margin_pct=18.5,
            status="ACTIVE",
            party_id=f"PTY-{idx+1:04d}",
            stage="CONVERTED",
            source=_SOURCES[idx % len(_SOURCES)],
        ))
    db.add_all(customers)
    db.commit()


# ============================================================ assignments
def _seed_assignments(db):
    assignments = []
    asg_num = 1
    for i, name in enumerate(_PARTY_NAMES):
        stage = _STAGES[i % len(_STAGES)]
        if stage == "UNASSIGNED":
            continue
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        is_active = stage not in ("CONVERTED", "LOST")
        assignments.append(PartyAssignment(
            assignment_id=f"ASG-{asg_num:04d}",
            party_id=f"PTY-{i+1:04d}",
            hunter_id=htr_id,
            manager_id=mgr_id,
            territory_id=ter_id,
            role_type="PRIMARY",
            assigned_from=d(90 - i),
            assigned_to=None if is_active else d(10 - i % 5),
            is_current="YES" if is_active else "NO",
            reason="Initial assignment",
            reassigned_by="USR-0002" if mgr_id == "MGR-0001" else "USR-0003",
            created_at=dt(90 - i),
        ))
        asg_num += 1
    db.add_all(assignments)
    db.commit()


# ============================================================ visits
def _seed_visits(db):
    visits = []
    v_num = 1
    for i in range(0, 30):
        stage = _STAGES[i % len(_STAGES)]
        if stage in ("UNASSIGNED",):
            continue
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        outcomes = ["POSITIVE", "NEUTRAL", "FOLLOW_UP_NEEDED", "ORDER_EXPECTED"]
        visits.append(VisitLog(
            visit_id=f"VIS-{v_num:04d}",
            party_id=f"PTY-{i+1:04d}",
            hunter_id=htr_id,
            territory_id=ter_id,
            visit_date=d(i * 3 + 1),
            visit_type="IN_PERSON",
            checkin_time="10:30",
            checkout_time="12:00",
            outcome=outcomes[i % len(outcomes)],
            remarks=f"Met with owner, discussed product catalogue.",
            next_followup_date=d(i * 3 - 7) if i > 2 else None,
        ))
        v_num += 1
    db.add_all(visits)
    db.commit()


# ============================================================ sales orders
_ORDER_STATUSES = ["APPROVED", "APPROVED", "APPROVED", "PENDING_APPROVAL", "PENDING_APPROVAL", "REJECTED", "REWORK"]

def _seed_sales_orders(db):
    order_num = 1
    so_line_num = 1

    for i in range(25):
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        status = _ORDER_STATUSES[i % len(_ORDER_STATUSES)]
        cst_idx = (i % 4) + 1

        so_id = f"SO-{order_num:04d}"
        submitted_at = dt(60 - i * 2)
        approved_at = dt(58 - i * 2) if status == "APPROVED" else None
        rejected_at = dt(58 - i * 2) if status == "REJECTED" else None

        # Line 1 — always present
        sol_id1 = f"SOL-{so_line_num:04d}"
        product_id = f"P-{(i % 8) + 1:04d}"
        qty = (i % 3) + 1
        gold_amount = 20900.0 + (i * 2000)
        diamond_amount = 18000.0 + (i * 1500)
        making = 3500.0 + (i * 200)
        selling_price = 49500.0 + (i * 3000)
        line_total = selling_price * qty

        db.add(SalesOrderLine(sol_id=sol_id1, so_id=so_id, product_id=product_id, variant_sku=f"P-{(i%8)+1:04d}-18K", quantity=qty, item_status="ACTIVE"))
        db.add(SalesOrderLineGold(sol_id=sol_id1, gold_kt="18KT", gold_rate_per_gm=5500.0, metal_weight_per_unit=3.8, finding_per_unit=0.2, gross_weight_per_unit=4.5, gold_amount_per_unit=gold_amount, gold_colour="Yellow", gross_weight=4.5 * qty))
        db.add(SalesOrderLinePricing(sol_id=sol_id1, gold_amount_per_unit=gold_amount, making_charges_per_unit=making, diamond_amount_per_unit=diamond_amount, base_price_per_unit=gold_amount + making + diamond_amount, margin_pct=18.5, selling_price_per_unit=selling_price, final_amount=selling_price * qty, line_total=line_total))

        if i % 3 == 0:  # Some lines have diamonds
            db.add(SalesOrderLineDiamond(sol_id=sol_id1, diamond_line_no=1, pieces_per_unit=1, carats_per_unit=0.30, diamond_amount_per_unit=diamond_amount, pointer="30", rate_per_carat=60000, shape="Round", quality="VS", size_mm="4.2"))

        so_line_num += 1
        total_amount = line_total

        db.add(SalesOrder(
            so_id=so_id,
            order_date=d(61 - i * 2),
            customer_id=f"CST-{cst_idx:04d}",
            party_id=f"PTY-{(i % 4) * 4 + 14 + 1:04d}",  # converted parties
            order_type="SHOWROOM" if i % 2 == 0 else "FIELD",
            status=status,
            total_amount=total_amount,
            hunter_id=htr_id,
            manager_id=mgr_id,
            territory_id=ter_id,
            submitted_at=submitted_at,
            approved_at=approved_at,
            rejected_at=rejected_at,
            decided_by=mgr_id if status in ("APPROVED", "REJECTED") else None,
            rejection_reason="Pricing mismatch" if status == "REJECTED" else None,
            updated_at=submitted_at,
        ))

        db.add(SalesOrderPayments(
            so_id=so_id,
            payment_status="PAID" if status == "APPROVED" and i % 3 != 0 else "CREDIT",
            payment_method="RTGS" if i % 2 == 0 else "CHEQUE",
            payment_paid_amount=total_amount if status == "APPROVED" and i % 3 != 0 else total_amount * 0.3,
            payment_due_amount=0 if status == "APPROVED" and i % 3 != 0 else total_amount * 0.7,
            credit_days=30,
            credit_due_date=d(-30) if status == "APPROVED" else None,
        ))

        if status == "APPROVED":
            db.add(OrderApproval(
                so_id=so_id,
                approval_type="MANAGER_APPROVAL",
                action="APPROVED",
                approver_id=mgr_id,
                order_total=total_amount,
                approver_limit=500000.0 if mgr_id == "MGR-0001" else 750000.0,
                remarks="Approved after review",
                decided_at=approved_at,
                created_at=approved_at,
            ))
        elif status == "REJECTED":
            db.add(OrderApproval(
                so_id=so_id,
                approval_type="MANAGER_APPROVAL",
                action="REJECTED",
                approver_id=mgr_id,
                order_total=total_amount,
                decision_reason="Pricing mismatch",
                remarks="Please re-negotiate",
                decided_at=rejected_at,
                created_at=rejected_at,
            ))

        order_num += 1

    db.commit()


# ============================================================ activity logs
def _seed_activity_logs(db):
    logs = []
    for i in range(30):
        stage = _STAGES[i % len(_STAGES)]
        if stage == "UNASSIGNED":
            continue
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        actor_id = "USR-0002" if mgr_id == "MGR-0001" else "USR-0003"
        actor_name = "Rakesh Sharma" if mgr_id == "MGR-0001" else "Priya Mehta"
        logs.append(ActivityLog(
            entity_type="PARTY",
            entity_id=f"PTY-{i+1:04d}",
            action="ASSIGNED",
            actor_id=actor_id,
            actor_role="manager",
            actor_name=actor_name,
            old_value="UNASSIGNED",
            new_value="ASSIGNED",
            field_changed="stage",
            note=f"Party assigned to hunter {htr_id}",
            related_entity_type="HUNTER",
            related_entity_id=htr_id,
            timestamp=dt(90 - i),
        ))
    db.add_all(logs)
    db.commit()


# ============================================================ stage history
def _seed_stage_history(db):
    history = []
    trans = [
        ("UNASSIGNED", "ASSIGNED"),
        ("ASSIGNED", "CONTACTED"),
        ("CONTACTED", "MEETING_SCHEDULED"),
    ]
    for i in range(20):
        stage = _STAGES[i % len(_STAGES)]
        if stage == "UNASSIGNED":
            continue
        ter_id, mgr_id, htr_id = _TERRITORY_MAP.get(i % 20, ("TER-0001", "MGR-0001", "HTR-0001"))
        from_s, to_s = trans[i % len(trans)]
        history.append(PartyStageHistory(
            party_id=f"PTY-{i+1:04d}",
            from_stage=from_s,
            to_stage=to_s,
            changed_by="USR-0002" if mgr_id == "MGR-0001" else "USR-0003",
            changed_by_role="manager",
            transitioned_at=dt(80 - i),
        ))
    db.add_all(history)
    db.commit()


# ============================================================ notes
def _seed_notes(db):
    notes = [
        ManagerNote(entity_type="PARTY", entity_id="PTY-0003", note_type="FOLLOWUP",  note_text="Owner interested in Diamond Ring collection. Schedule demo next week.", is_private=False, created_by="USR-0002", created_by_name="Rakesh Sharma", created_at=dt(15)),
        ManagerNote(entity_type="PARTY", entity_id="PTY-0005", note_type="CONCERN",   note_text="Price sensitivity — please keep margin negotiable.", is_private=True,  created_by="USR-0002", created_by_name="Rakesh Sharma", created_at=dt(10)),
        ManagerNote(entity_type="PARTY", entity_id="PTY-0010", note_type="GENERAL",   note_text="Good prospect. Owner has been in business 15 years.", is_private=False,  created_by="USR-0003", created_by_name="Priya Mehta",   created_at=dt(8)),
        ManagerNote(entity_type="ORDER", entity_id="SO-0001",  note_type="GENERAL",   note_text="Priority order — customer needs delivery before Diwali.", is_private=False, created_by="USR-0002", created_by_name="Rakesh Sharma", created_at=dt(5)),
        ManagerNote(entity_type="HUNTER", entity_id="HTR-0002", note_type="OBSERVATION", note_text="Consistent performer. Recommend for additional territory.", is_private=True, created_by="USR-0002", created_by_name="Rakesh Sharma", created_at=dt(20)),
    ]
    db.add_all(notes)
    db.commit()


# ============================================================ discount rules
def _seed_discount_rules(db):
    rules = [
        DiscountRule(rule_name="Global Standard Discount",      scope_type="GLOBAL",    scope_reference_id=None,       max_discount_pct=10.0, approval_threshold_pct=5.0,  min_margin_pct=12.0, effective_from=d(180), effective_to=None,   priority=1, created_by="USR-0001", status="ACTIVE", created_at=dt(180), updated_at=dt(10)),
        DiscountRule(rule_name="North Region Premium",          scope_type="TERRITORY", scope_reference_id="TER-0001", max_discount_pct=12.0, approval_threshold_pct=8.0,  min_margin_pct=10.0, effective_from=d(90),  effective_to=None,   priority=2, created_by="USR-0002", status="ACTIVE", created_at=dt(90),  updated_at=dt(5)),
        DiscountRule(rule_name="Mumbai Market Discount",        scope_type="TERRITORY", scope_reference_id="TER-0004", max_discount_pct=15.0, approval_threshold_pct=10.0, min_margin_pct=8.0,  effective_from=d(120), effective_to=None,   priority=2, created_by="USR-0003", status="ACTIVE", created_at=dt(120), updated_at=dt(3)),
        DiscountRule(rule_name="Festival Season Special",       scope_type="GLOBAL",    scope_reference_id=None,       max_discount_pct=18.0, approval_threshold_pct=12.0, min_margin_pct=6.0,  effective_from=d(60),  effective_to=d(-30), priority=1, created_by="USR-0001", status="INACTIVE", created_at=dt(60), updated_at=dt(30)),
        DiscountRule(rule_name="Premium Customer Discount",     scope_type="CUSTOMER",  scope_reference_id="CST-0001", max_discount_pct=20.0, approval_threshold_pct=15.0, min_margin_pct=5.0,  effective_from=d(45),  effective_to=None,   priority=3, created_by="USR-0002", status="ACTIVE", created_at=dt(45),  updated_at=dt(1)),
    ]
    db.add_all(rules)
    db.commit()


# ============================================================ entry point
if __name__ == "__main__":
    reseed()
