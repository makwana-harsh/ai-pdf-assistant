import os
from dotenv import load_dotenv

load_dotenv()  # Loads variables from .env

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./rag_app.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    IS_PROD: bool = os.getenv("ENVIRONMENT", "development") == "production"

settings = Settings()