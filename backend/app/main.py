from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.routers import complaints
from app.config import CORS_ORIGINS

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AIVOA AI Complaint Management System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(complaints.router)


@app.get("/")
def health():
    return {"status": "ok", "service": "aivoa-complaint-backend"}
