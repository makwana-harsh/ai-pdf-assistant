from groq import Groq
from app.core.config import settings

client = Groq(api_key=settings.GROQ_API_KEY)

def stream_rag_answer(question: str, sources: list[dict], history: list[dict]):
    context = "\n\n".join(
        f"[File: {s['filename']} | Page: {s['page_number']}]\n{s['chunk_text']}"
        for s in sources
    )

    messages = [
        {
            "role": "system",
            "content": (
                "You are a helpful AI document assistant. Answer the user's question using ONLY "
                "the provided context. Always cite the source filename and page number like "
                "[filename, Page X]. If the answer is not in the context, say you don't know."
            ),
        }
    ]

    for msg in history:
        messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({
        "role": "user",
        "content": f"Context:\n{context}\n\nQuestion: {question}",
    })

    stream = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=messages,
        temperature=0.2,
        stream=True,
    )

    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            yield chunk.choices[0].delta.content