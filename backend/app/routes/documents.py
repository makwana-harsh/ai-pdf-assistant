import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Document, Chunk, User
from app.core.security import get_current_user
from app.routes.chats import get_user_chat
from app.services.cloudinary_service import upload_raw_file, get_file_url
from app.services.pdf_service import extract_chunks
from app.services.vector_service import add_chunks_to_index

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
            raise HTTPException(status_code=400, detail=f"File must be 1B–10MB: {file.filename}")

        # 1. Extract text chunks first (prevents saving empty/scanned PDFs)
        extracted = extract_chunks(file_bytes, ext)
        if not extracted:
            raise HTTPException(status_code=400, detail=f"No readable text found in: {file.filename}")

        # 2. Save document row to get doc.id
        doc = Document(chat_id=chat.id, filename=file.filename, status="uploading")
        db.add(doc)
        db.commit()
        db.refresh(doc)

        # 3. Upload to Cloudinary: ai_pdf_assistant/users/user_{id}/chat_{id}/doc_{id}.pdf
        folder = f"ai_pdf_assistant/users/user_{current_user.id}/chat_{chat.id}"
        public_id = f"{folder}/doc_{doc.id}{ext}"
        try:
            res = upload_raw_file(file_bytes, public_id, folder)
            doc.cloudinary_public_id = res["public_id"]
        except Exception as e:
            db.delete(doc)
            db.commit()
            raise HTTPException(status_code=500, detail=f"Cloudinary upload failed: {str(e)}")


        # 4. Generate embeddings, update FAISS + Cloudinary, and save chunks with vector_ids
        texts = [c["chunk_text"] for c in extracted]
        start_id = add_chunks_to_index(current_user.id, chat.id, texts)

        chunk_rows = [
            Chunk(
                document_id=doc.id,
                chunk_text=c["chunk_text"],
                page_number=c["page_number"],
                vector_id=start_id + i,
            )
            for i, c in enumerate(extracted)
        ]
        db.add_all(chunk_rows)
        doc.status = "ready"
        db.commit()

        uploaded_docs.append({
            "id": doc.id,
            "filename": doc.filename,
            "status": doc.status,
            "chunks_count": len(chunk_rows),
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

@router.get("/{doc_id}/chunks")
def get_document_chunks(
    chat_id: int,
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat = get_user_chat(chat_id, current_user, db)
    doc = db.query(Document).filter(Document.id == doc_id, Document.chat_id == chat.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return db.query(Chunk).filter(Chunk.document_id == doc.id).limit(20).all()