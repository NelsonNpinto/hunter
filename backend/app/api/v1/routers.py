from .auth import router as auth_router
from .roles import router as roles_router
from .products import router as products_router
from .customer import router as customers_router
from .assignments import router as assignments_router
from .orders import router as orders_router
from fastapi import APIRouter

router = APIRouter()
router.include_router(auth_router, prefix="/auth", tags=["auth"])
router.include_router(roles_router, prefix="/roles", tags=["roles"])
router.include_router(assignments_router, prefix="/assignments", tags=["assignments"])
router.include_router(products_router, prefix="/products", tags=["products"])
router.include_router(customers_router, prefix="/customers", tags=["customers"])
router.include_router(orders_router, prefix="/orders", tags=["orders"])
