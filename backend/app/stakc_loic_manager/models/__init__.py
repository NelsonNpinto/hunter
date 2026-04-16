# SQLAlchemy models for sales_mgr schema
# Import order matters — Base must be registered before any model is referenced

from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.models.manager import Manager
from app.stakc_loic_manager.models.hunter import Hunter
from app.stakc_loic_manager.models.party import PartyMaster
from app.stakc_loic_manager.models.territory import Territory
from app.stakc_loic_manager.models.customer import CustomerMaster
from app.stakc_loic_manager.models.assignment import PartyAssignment
from app.stakc_loic_manager.models.visit import VisitLog
from app.stakc_loic_manager.models.sales_order import (
    SalesOrder,
    SalesOrderLine,
    SalesOrderLineGold,
    SalesOrderLineDiamond,
    SalesOrderLinePricing,
    SalesOrderPayments,
)
from app.stakc_loic_manager.models.product import (
    ProductMaster,
    ProductVariant,
    ProductStoneDetail,
)
from app.stakc_loic_manager.models.audit import (
    ActivityLog,
    PartyStageHistory,
    OrderApproval,
    ManagerNote,
)
from app.stakc_loic_manager.models.discount import DiscountRule, DiscountException
from app.stakc_loic_manager.models.analytics import (
    PerformanceSnapshot,
    SalesInvoice,
    SalesPayment,
)

__all__ = [
    # Users / Auth
    "User",
    "Manager",
    "Hunter",
    # Core domain
    "PartyMaster",
    "Territory",
    "CustomerMaster",
    "PartyAssignment",
    "VisitLog",
    # Orders
    "SalesOrder",
    "SalesOrderLine",
    "SalesOrderLineGold",
    "SalesOrderLineDiamond",
    "SalesOrderLinePricing",
    "SalesOrderPayments",
    # Products
    "ProductMaster",
    "ProductVariant",
    "ProductStoneDetail",
    # Audit / Activity
    "ActivityLog",
    "PartyStageHistory",
    "OrderApproval",
    "ManagerNote",
    # Discounts
    "DiscountRule",
    "DiscountException",
    # Analytics (read-only)
    "PerformanceSnapshot",
    "SalesInvoice",
    "SalesPayment",
]
