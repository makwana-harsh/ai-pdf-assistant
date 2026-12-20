from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from app.db.database import get_db
from app.db.models import Chat, Message, User
from app.core.security import get_current_user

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

@router.post("")
def create_chat(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = Chat(user_id=current_user.id, title="New Chat")
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return chat

@router.get("")
def get_all_chats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Chat)
        .filter(Chat.user_id == current_user.id)
        .order_by(Chat.updated_at.desc())
        .all()
    )

@router.get("/{chat_id}")
def get_chat(chat_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = get_user_chat(chat_id, current_user, db)
    messages = (
        db.query(Message)
        .filter(Message.chat_id == chat.id)
        .order_by(Message.created_at.asc())
        .all()
    )
    return {"chat": chat, "messages": messages}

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
    db.delete(chat)
    db.commit()
    return {"message": "Chat deleted"}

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
def get_messages(chat_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat = get_user_chat(chat_id, current_user, db)
    return (
        db.query(Message)
        .filter(Message.chat_id == chat.id)
        .order_by(Message.created_at.asc())
        .all()
    )