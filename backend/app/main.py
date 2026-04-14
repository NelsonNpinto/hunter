from fastapi import FastAPI
from app.huter_app.main import app as huter_app
from app.stakc_loic_manager.main import app as stakc_loic_manager_app

app = FastAPI(
    title="Backend Gateway",
    description="Gateway app that mounts multiple backends",
    version="1.0.0",
)

@app.get("/")
async def root():
    return {"message": "Hello World"}

app.mount("/hunter", huter_app)
app.mount("/stack", stakc_loic_manager_app)

