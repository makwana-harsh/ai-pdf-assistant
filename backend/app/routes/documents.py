import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Document, User
from app.core.security import get_current_user
from app.routes.chats import get_user_chat
from app.services.cloudinary_service import upload_raw_file, get_file_url

router = APIRouter(prefix="/chats/{chat_id}/documents", tags=["Documents"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTS = {".pdf", ".txt"}

@router.post("")
async def upload_documents(
    chat_id: int,
    files: list[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat = get_user_chat(chat_id, current_user, db)
    uploaded_docs = []

    for file in files:
        ext = os.path.splitext(file.filename or "")[1].lower()
        if ext not in ALLOWED_EXTS:
            raise HTTPException(status_code=400, detail=f"Only {ALLOWED_EXTS} allowed: {file.filename}")

        file_bytes = await file.read()
        if len(file_bytes) == 0 or len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail=f"File must be between 1B and 10MB: {file.filename}")

        # 1. Save row first to get doc.id
        doc = Document(chat_id=chat.id, filename=file.filename, status="uploading")
        db.add(doc)
        db.commit()
        db.refresh(doc)

        # 2. Upload to ai_pdf_assistant/users/user_{id}/chat_{id}/doc_{id}.pdf
        folder = f"ai_pdf_assistant/users/user_{current_user.id}/chat_{chat.id}"
        public_id = f"{folder}/doc_{doc.id}{ext}"
        try:
            res = upload_raw_file(file_bytes, public_id, folder)
            doc.cloudinary_public_id = res["public_id"]
            doc.status = "uploaded"
            db.commit()
            db.refresh(doc)
        except Exception as e:
            db.delete(doc)
            db.commit()
            raise HTTPException(status_code=500, detail=f"Cloudinary upload failed: {str(e)}")

        uploaded_docs.append({
            "id": doc.id,
            "filename": doc.filename,
            "status": doc.status,
            "url": res["secure_url"],
        })

    return {"uploaded": uploaded_docs}

@router.get("")
def get_documents(
    chat_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat = get_user_chat(chat_id, current_user, db)
    docs = db.query(Document).filter(Document.chat_id == chat.id).order_by(Document.uploaded_at.desc()).all()
    return [
        {
            "id": d.id,
            "filename": d.filename,
            "status": d.status,
            "uploaded_at": d.uploaded_at,
            "url": get_file_url(d.cloudinary_public_id) if d.cloudinary_public_id else None,
        }
        for d in docs
    ]