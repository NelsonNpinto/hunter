from .auth import router as auth_router
from .roles import router as roles_router
from .products import router as products_router
from .customer import router as customers_router
from .sales_order import router as sales_order_router
from .party_alocated import router as party_allocated_router
from .carts_product import router as carts_product_router
from .gold_diamond_pricing import router as gold_diamond_pricing_router
from fastapi import APIRouter

router = APIRouter()
router.include_router(auth_router, prefix="/auth", tags=["auth"])
router.include_router(roles_router, prefix="/roles", tags=["roles"])
router.include_router(products_router, prefix="/products", tags=["products"])
router.include_router(customers_router, prefix="/customers", tags=["customers"])
router.include_router(carts_product_router, prefix="/carts", tags=["carts"])
router.include_router(sales_order_router, tags=["sales_orders"])
router.include_router(gold_diamond_pricing_router, tags=["gold_diamond_pricing"])
router.include_router(party_allocated_router, prefix="/party", tags=["party"])