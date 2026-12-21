from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from app.db.database import get_db
from app.db.models import Chat, Message, User
from app.core.security import get_current_user
from app.services.cloudinary_service import delete_chat_folder
from typing import Optional

router = APIRouter(prefix="/chats", tags=["Chats"])

class UpdateTitleBody(BaseModel):
    title: str

class MessageBody(BaseModel):
    role: str = "user"   # "user" or "assistant"
    content: str

# Helper: ensures user owns the chat
def get_user_chat(chat_id: int, user: User, db: Session) -> Chat:
    chat = db.query(Chat).filter(Chat.id == chat_id, Chat.user_id == user.id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat

def fetch_messages_page(db: Session, chat_id: int, limit: int, before_id: Optional[int] = None):
    query = db.query(Message).filter(Message.chat_id == chat_id)
    if before_id is not None:
        query = query.filter(Message.id < before_id)
    rows = query.order_by(Message.id.desc()).limit(limit + 1).all()
    has_more = len(rows) > limit
    return list(reversed(rows[:limit])), has_more  # Chronological order (oldest -> newest)

@router.post("")
def create_chat(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = Chat(user_id=current_user.id, title="New Chat")
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return chat

@router.get("")
def get_all_chats(
    limit: int = 20,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Chat)
        .filter(Chat.user_id == current_user.id)
        .order_by(Chat.updated_at.desc())
        .offset(offset)
        .limit(limit + 1)
        .all()
    )
    return {"chats": rows[:limit], "has_more": len(rows) > limit}

@router.get("/{chat_id}")
def get_chat(
    chat_id: int,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat = get_user_chat(chat_id, current_user, db)
    messages, has_more = fetch_messages_page(db, chat.id, limit)
    return {"chat": chat, "messages": messages, "has_more": has_more}

@router.patch("/{chat_id}")
def update_title(chat_id: int, body: UpdateTitleBody, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = get_user_chat(chat_id, current_user, db)
    if not body.title.strip():
        raise HTTPException(status_code=400, detail="Title cannot be empty")
    chat.title = body.title.strip()
    db.commit()
    db.refresh(chat)
    return chat


@router.delete("/{chat_id}")
def delete_chat(chat_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = get_user_chat(chat_id, current_user, db)
    delete_chat_folder(current_user.id, chat.id)  # <-- Wipes PDFs & faiss.index from Cloudinary
    db.delete(chat)                                # <-- Cascades documents, chunks, messages in SQLite
    db.commit()
    return {"message": "Chat and all files deleted"}

@router.post("/{chat_id}/messages")
def add_message(chat_id: int, body: MessageBody, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.role not in ("user", "assistant"):
        raise HTTPException(status_code=400, detail="Role must be 'user' or 'assistant'")
    text = body.content.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    chat = get_user_chat(chat_id, current_user, db)

    # Auto-title chat from 1st user message (ChatGPT style)
    if body.role == "user" and chat.title == "New Chat":
        msg_count = db.query(Message).filter(Message.chat_id == chat.id).count()
        if msg_count == 0:
            chat.title = text[:45] + ("..." if len(text) > 45 else "")

    msg = Message(chat_id=chat.id, role=body.role, content=text)
    chat.updated_at = func.now()  # Bump chat to top of sidebar
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"message": msg, "chat_title": chat.title}

@router.get("/{chat_id}/messages")
def get_messages(
    chat_id: int,
    limit: int = 20,
    before_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat = get_user_chat(chat_id, current_user, db)
    messages, has_more = fetch_messages_page(db, chat.id, limit, before_id)
    return {"messages": messages, "has_more": has_more}