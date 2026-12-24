from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import engine, Base
from app.db import models
from app.core.config import settings
from app.db.migrations import ensure_usernames
from app.routes import auth, chats, documents 

Base.metadata.create_all(bind=engine)
ensure_usernames(engine)

app = FastAPI(title="Multi-Doc RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.FRONTEND_URL.split(","),
    allow_credentials=True,                   # Required for cookies
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chats.router)
app.include_router(documents.router)  