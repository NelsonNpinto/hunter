from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.stakc_loic_manager.api.v1.routers import router as api_v1_router
from app.stakc_loic_manager.core.database import Base, engine

# Register all models with SQLAlchemy metadata before create_all
import app.stakc_loic_manager.models  # noqa: F401

app = FastAPI(
    title="Sales Manager API",
    description="Manager-facing backend for the Sales Manager platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    """Create the sales_mgr schema and all tables on first boot."""
    with engine.connect() as conn:
        conn.execute(text("CREATE SCHEMA IF NOT EXISTS sales_mgr"))
        conn.commit()
    Base.metadata.create_all(bind=engine)


@app.get("/")
async def root():
    return {"message": "Sales Manager API v2.0 — running"}


app.include_router(api_v1_router, prefix="/api/v1")

