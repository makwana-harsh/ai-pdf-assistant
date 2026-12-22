import os
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from app.services.cloudinary_service import upload_raw_file, download_raw_file

CACHE_DIR = "faiss_cache"
os.makedirs(CACHE_DIR, exist_ok=True)

# Loaded once when server starts (384-dim vectors)
embed_model = SentenceTransformer("all-MiniLM-L6-v2")
VECTOR_DIM = 384

def _local_path(chat_id: int) -> str:
    return os.path.join(CACHE_DIR, f"chat_{chat_id}.index")

def _cloudinary_paths(user_id: int, chat_id: int) -> tuple[str, str]:
    folder = f"ai_pdf_assistant/users/user_{user_id}/chat_{chat_id}"
    return folder, f"{folder}/faiss.index"

def load_chat_index(user_id: int, chat_id: int) -> faiss.Index | None:
    path = _local_path(chat_id)
    if os.path.exists(path):
        return faiss.read_index(path)

    # Reload from Cloudinary if local cache is missing (e.g., server restarted)
    _, public_id = _cloudinary_paths(user_id, chat_id)
    data = download_raw_file(public_id)
    if data:
        with open(path, "wb") as f:
            f.write(data)
        return faiss.read_index(path)
    return None

def add_chunks_to_index(user_id: int, chat_id: int, texts: list[str]) -> int:
    index = load_chat_index(user_id, chat_id) or faiss.IndexFlatL2(VECTOR_DIM)
    start_id = index.ntotal

    embeddings = embed_model.encode(texts, convert_to_numpy=True).astype("float32")
    index.add(embeddings)

    # Save locally + sync to Cloudinary
    path = _local_path(chat_id)
    faiss.write_index(index, path)
    folder, public_id = _cloudinary_paths(user_id, chat_id)
    with open(path, "rb") as f:
        upload_raw_file(f.read(), public_id, folder)

    return start_id

def delete_local_index(chat_id: int):
    path = _local_path(chat_id)
    if os.path.exists(path):
        os.remove(path)

def search_chat_index(
    user_id: int,
    chat_id: int,
    query: str,
    allowed_vector_ids: list[int] | None = None,
    k: int = 5,
) -> list[int]:
    index = load_chat_index(user_id, chat_id)
    if not index or index.ntotal == 0:
        return []

    q_vec = embed_model.encode([query], convert_to_numpy=True).astype("float32")

    if allowed_vector_ids is not None:
        if not allowed_vector_ids:
            return []
        ids_arr = np.array(allowed_vector_ids, dtype="int64")
        sel = faiss.IDSelectorBatch(len(ids_arr), faiss.swig_ptr(ids_arr))
        params = faiss.SearchParameters(sel=sel)
        _, indices = index.search(q_vec, min(k, len(allowed_vector_ids)), params=params)
    else:
        _, indices = index.search(q_vec, min(k, index.ntotal))

    return [int(i) for i in indices[0] if i != -1]
