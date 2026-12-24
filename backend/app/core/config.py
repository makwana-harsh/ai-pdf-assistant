import os
from dotenv import load_dotenv

load_dotenv()  # Loads variables from .env

class Settings:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./rag_app.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    IS_PROD: bool = os.getenv("ENVIRONMENT", "development") == "production"
    CLOUDINARY_CLOUD_NAME: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    CLOUDINARY_API_KEY: str = os.getenv("CLOUDINARY_API_KEY", "")
    CLOUDINARY_API_SECRET: str = os.getenv("CLOUDINARY_API_SECRET", "")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")  # comma-separated

settings = Settings()