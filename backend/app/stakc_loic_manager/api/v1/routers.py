from fastapi import APIRouter

from .auth import router as auth_router
from .activity import router as activity_router
from .analytics_v2 import router as analytics_router
from .assignments import router as assignments_router
from .customers import router as customers_router
from .dashboard import router as dashboard_router
from .discount_rules import router as discount_rules_router
from .hunters import router as hunters_router
from .leads import router as leads_router
from .notes import router as notes_router
from .orders import router as orders_router
from .products import router as products_router
from .system import router as system_router
from .territories import router as territories_router
from .visits import router as visits_router
from .notifications import router as notifications_router

router = APIRouter()

# Auth (no /manager prefix — public login/register)
router.include_router(auth_router, prefix="/auth", tags=["Auth"])

router.include_router(dashboard_router,   prefix="/dashboard",          tags=["Dashboard"])
router.include_router(products_router,    prefix="/products",           tags=["Products"])
router.include_router(customers_router,   prefix="/customers",          tags=["Customers"])
router.include_router(discount_rules_router, prefix="",                 tags=["Discount Rules"])
router.include_router(system_router,      prefix="",                    tags=["System"])
router.include_router(assignments_router, prefix="/hunter-assignments", tags=["Assignments"])
router.include_router(leads_router,       prefix="/leads",              tags=["Leads"])
router.include_router(notes_router,       prefix="/notes",              tags=["Notes"])
router.include_router(orders_router,      prefix="/orders",             tags=["Orders"])
router.include_router(hunters_router,     prefix="/hunters",            tags=["Hunters"])
router.include_router(territories_router, prefix="/territories",        tags=["Territories"])
router.include_router(analytics_router,   prefix="/analytics",          tags=["Analytics"])
router.include_router(activity_router,    prefix="/activity",           tags=["Activity"])
router.include_router(visits_router,      prefix="/visits",             tags=["Visits"])
router.include_router(notifications_router, prefix="/notifications",    tags=["Notifications"])
