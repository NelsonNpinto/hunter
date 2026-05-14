from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .api.v1.routers import router as api_v1_router
from .api.v1 import order_flags
from .core.config import settings
from .core.database import engine

from . import models  # noqa: F401

app = FastAPI(
    title="StackLogix Jewellery Sales Manager API",
    description="Manager-facing backend for the Sales Manager platform",
    version="2.0.0",
)

origins = [o.strip() for o in settings.cors_origins.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "*")
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
        headers={
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
        },
    )


@app.on_event("startup")
def on_startup():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))


@app.get("/")
async def root():
    return {"message": "StackLogix Jewellery Sales Manager API running"}


app.include_router(api_v1_router, prefix="/api")
app.include_router(order_flags.router, prefix="/api/v1", tags=["order-flags"])
