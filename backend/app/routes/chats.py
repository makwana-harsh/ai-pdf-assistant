from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from app.db.database import get_db
from app.db.models import Chat, Message, User
from app.core.security import get_current_user
from app.services.cloudinary_service import delete_chat_folder
from typing import Optional
from app.services.vector_service import delete_local_index
from app.db.models import Chat, Message, Document, Chunk, User
from app.services.vector_service import search_chat_index
# from app.services.rag_service import generate_rag_answer
import json
from fastapi.responses import StreamingResponse
from app.db.database import get_db, SessionLocal
from app.services.rag_service import stream_rag_answer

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
    delete_chat_folder(current_user.id, chat.id)
    delete_local_index(chat.id)   # <-- Add this line
    db.delete(chat)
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


class AskBody(BaseModel):
    question: str
    document_ids: Optional[list[int]] = None  # None/empty = search ALL docs in chat

@router.post("/{chat_id}/ask")
def ask_question(
    chat_id: int,
    body: AskBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    chat = get_user_chat(chat_id, current_user, db)

    # 1. Allowed vector IDs (Single / Multiple / All docs)
    allowed_vector_ids = None
    if body.document_ids:
        rows = (
            db.query(Chunk.vector_id)
            .join(Document, Chunk.document_id == Document.id)
            .filter(Document.chat_id == chat.id, Document.id.in_(body.document_ids))
            .all()
        )
        allowed_vector_ids = [r[0] for r in rows]
        if not allowed_vector_ids:
            raise HTTPException(status_code=400, detail="No indexed chunks found for selected documents")

    # 2. Vector search via FAISS (k=10)
    matched_ids = search_chat_index(current_user.id, chat.id, question, allowed_vector_ids, k=10)
    if not matched_ids:
        raise HTTPException(status_code=400, detail="Please upload at least one document to this chat first")

    # 3. Fetch chunks + filename + page_number
    chunk_rows = (
        db.query(Chunk, Document.filename, Document.id)
        .join(Document, Chunk.document_id == Document.id)
        .filter(Document.chat_id == chat.id, Chunk.vector_id.in_(matched_ids))
        .all()
    )
    chunk_map = {
        c.vector_id: {
            "document_id": doc_id,
            "filename": fname,
            "page_number": c.page_number,
            "chunk_text": c.chunk_text,
        }
        for c, fname, doc_id in chunk_rows
    }
    sources = [chunk_map[vid] for vid in matched_ids if vid in chunk_map]

    # 4. Last 4 messages for follow-up context
    recent_msgs = (
        db.query(Message)
        .filter(Message.chat_id == chat.id)
        .order_by(Message.id.desc())
        .limit(4)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in reversed(recent_msgs)]

    # 5. Stream tokens + save to SQLite after stream completes
    def event_stream():
        full_parts = []
        try:
            for token in stream_rag_answer(question, sources, history):
                full_parts.append(token)
                yield f"data: {json.dumps({'type': 'token', 'content': token})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"
            return

        answer = "".join(full_parts)
        stream_db = SessionLocal()
        try:
            chat_row = stream_db.query(Chat).filter(Chat.id == chat_id).first()
            if chat_row.title == "New Chat":
                if stream_db.query(Message).filter(Message.chat_id == chat_id).count() == 0:
                    chat_row.title = question[:45] + ("..." if len(question) > 45 else "")

            user_msg = Message(chat_id=chat_id, role="user", content=question)
            ai_msg = Message(chat_id=chat_id, role="assistant", content=answer)
            chat_row.updated_at = func.now()
            stream_db.add_all([user_msg, ai_msg])
            stream_db.commit()
            stream_db.refresh(user_msg)
            stream_db.refresh(ai_msg)

            done_payload = {
                "type": "done",
                "chat_title": chat_row.title,
                "sources": [
                    {
                        "document_id": s["document_id"],
                        "filename": s["filename"],
                        "page_number": s["page_number"],
                        "snippet": s["chunk_text"][:150] + "...",
                    }
                    for s in sources
                ],
                "user_message_id": user_msg.id,
                "assistant_message_id": ai_msg.id,
            }
            yield f"data: {json.dumps(done_payload)}\n\n"
        finally:
            stream_db.close()

    return StreamingResponse(event_stream(), media_type="text/event-stream")