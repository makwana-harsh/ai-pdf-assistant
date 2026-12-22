from groq import Groq
from app.core.config import settings

client = Groq(api_key=settings.GROQ_API_KEY)

def generate_rag_answer(question: str, sources: list[dict], history: list[dict]) -> str:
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

    # Include last few messages for follow-up context
    for msg in history:
        messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({
        "role": "user",
        "content": f"Context:\n{context}\n\nQuestion: {question}",
    })

    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=messages,
        temperature=0.2,
    )
    return response.choices[0].message.content