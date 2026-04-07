from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.stakc_loic_manager.api.v1.routers import router as api_v1_router

app = FastAPI(
    title="Stakc Loic Manager API",
    description="Stakc Loic Manager API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "Stakc Loic Manager API"}


app.include_router(api_v1_router, prefix="/api/v1")
