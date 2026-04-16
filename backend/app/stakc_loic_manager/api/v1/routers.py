from fastapi import APIRouter

from .auth import router as auth_router
from .dashboard import router as dashboard_router
from .leads import router as leads_router
from .orders import router as orders_router
from .hunters import router as hunters_router
from .territories import router as territories_router
from .customers import router as customers_router
from .assignments import router as assignments_router
from .products import router as products_router
from .discount_rules import router as discount_router
from .notes import router as notes_router
from .activity import router as activity_router
from .analytics import router as analytics_router
from .visits import router as visits_router

router = APIRouter()

# Auth (no /manager prefix — public login/register)
router.include_router(auth_router, prefix="/auth", tags=["Auth"])

# Manager-scoped routes — Step 2
router.include_router(dashboard_router, prefix="/manager/dashboard",   tags=["Dashboard"])
router.include_router(leads_router,     prefix="/manager/leads",       tags=["Leads"])
router.include_router(orders_router,    prefix="/manager/orders",      tags=["Orders"])

# Manager-scoped routes — Step 3
router.include_router(hunters_router,     prefix="/manager/hunters",     tags=["Hunters"])
router.include_router(territories_router, prefix="/manager/territories", tags=["Territories"])
router.include_router(customers_router,   prefix="/manager/customers",   tags=["Customers"])
router.include_router(assignments_router, prefix="/manager/assignments", tags=["Assignments"])

# Manager-scoped routes — Step 4
router.include_router(products_router,  prefix="/manager/products",      tags=["Products"])
router.include_router(discount_router,  prefix="/manager",               tags=["Discounts"])
router.include_router(notes_router,     prefix="/manager/notes",         tags=["Notes"])
router.include_router(activity_router,  prefix="/manager/activity-log",  tags=["Activity Log"])

# Manager-scoped routes — Step 5
router.include_router(analytics_router, prefix="/manager/analytics",    tags=["Analytics"])
router.include_router(visits_router,    prefix="/manager/visits",       tags=["Visits"])



