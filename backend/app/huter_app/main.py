from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.huter_app.api.v1.routers import router as api_v1_router

app = FastAPI(
    title="Huter App API",
    description="Huter App API",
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
    return {"message": "Huter App API"}


app.include_router(api_v1_router, prefix="/api/v1")
