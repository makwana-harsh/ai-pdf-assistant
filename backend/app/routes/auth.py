from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.database import get_db
from app.db.models import User
from app.core.security import (
    hash_password, verify_password, create_token, decode_token,
    get_current_user, ACCESS_MINUTES, REFRESH_DAYS
)

router = APIRouter(prefix="/auth", tags=["Auth"])

# Controlled automatically by ENVIRONMENT in .env
COOKIE_OPTS = {
    "httponly": True,
    "secure": settings.IS_PROD,
    "samesite": "none" if settings.IS_PROD else "lax",
}

class RegisterBody(BaseModel):
    name: str
    username: str = Field(min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str

class LoginBody(BaseModel):
    username: str | None = None
    email: EmailStr | None = None
    password: str

def set_auth_cookies(response: Response, user_id: int):
    access = create_token(user_id, "access", timedelta(minutes=ACCESS_MINUTES))
    refresh = create_token(user_id, "refresh", timedelta(days=REFRESH_DAYS))
    response.set_cookie("access_token", access, **COOKIE_OPTS, max_age=ACCESS_MINUTES * 60)
    response.set_cookie("refresh_token", refresh, **COOKIE_OPTS, max_age=REFRESH_DAYS * 86400)

@router.post("/register")
def register(body: RegisterBody, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    username = body.username.strip().lower()
    if db.query(User).filter(func.lower(User.username) == username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    user = User(name=body.name, username=username, email=body.email, password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "User registered", "user_id": user.id}

@router.post("/login")
def login(body: LoginBody, response: Response, db: Session = Depends(get_db)):
    identifier = (body.username or body.email or "").strip().lower()
    if not identifier:
        raise HTTPException(status_code=422, detail="Username is required")
    user = db.query(User).filter(
        or_(
            func.lower(User.username) == identifier,
            func.lower(User.email) == identifier,
        )
    ).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    set_auth_cookies(response, user.id)
    return {"message": "Logged in", "user": {"id": user.id, "name": user.name, "username": user.username, "email": user.email}}

@router.post("/refresh")
def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    user_id = decode_token(token, "refresh")
    new_access = create_token(user_id, "access", timedelta(minutes=ACCESS_MINUTES))
    response.set_cookie("access_token", new_access, **COOKIE_OPTS, max_age=ACCESS_MINUTES * 60)
    return {"message": "Access token refreshed"}

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token", **COOKIE_OPTS)
    response.delete_cookie("refresh_token", **COOKIE_OPTS)
    return {"message": "Logged out"}

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "name": current_user.name, "username": current_user.username, "email": current_user.email}