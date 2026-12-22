import fitz  # PyMuPDF

def split_text(text: str, max_chars: int = 1000, overlap_words: int = 30) -> list[str]:
    words = text.split()  # Cleans extra spaces/newlines & never cuts words
    if not words:
        return []

    chunks, current, current_len = [], [], 0
    for word in words:
        if current_len + len(word) + 1 > max_chars and current:
            chunks.append(" ".join(current))
            current = current[-overlap_words:]
            current_len = sum(len(w) + 1 for w in current)
        current.append(word)
        current_len += len(word) + 1

    if current:
        chunks.append(" ".join(current))
    return chunks

def extract_chunks(file_bytes: bytes, ext: str) -> list[dict]:
    results = []
    if ext == ".pdf":
        with fitz.open(stream=file_bytes, filetype="pdf") as doc:
            for page_num, page in enumerate(doc, start=1):
                for chunk in split_text(page.get_text("text")):
                    results.append({"page_number": page_num, "chunk_text": chunk})
    elif ext == ".txt":
        text = file_bytes.decode("utf-8", errors="ignore")
        for chunk in split_text(text):
            results.append({"page_number": 1, "chunk_text": chunk})
    return results