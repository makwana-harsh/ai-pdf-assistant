import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { api, ask } from "./api";

export default function Conversation({ chatId, onTitle }) {
  const [msgs, setMsgs] = useState([]);
  const [more, setMore] = useState(false);
  const [docs, setDocs] = useState([]);
  const [picked, setPicked] = useState([]);
  const [panel, setPanel] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [upload, setUpload] = useState("");
  const [error, setError] = useState("");
  const box = useRef(), keep = useRef(null), stick = useRef(true);
  const loadDocs = () => api(`/chats/${chatId}/documents`).then(setDocs).catch((e) => setError(e.message));

  useEffect(() => {
    api(`/chats/${chatId}?limit=20`).then((d) => { setMsgs(d.messages); setMore(d.has_more); }).catch((e) => setError(e.message));
    loadDocs();
  }, []);

  // Keep position when older messages are added; otherwise follow the newest
  useLayoutEffect(() => {
    const el = box.current;
    if (keep.current !== null) { el.scrollTop = el.scrollHeight - keep.current; keep.current = null; }
    else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  async function older() {
    try {
      const d = await api(`/chats/${chatId}/messages?limit=20&before_id=${msgs[0].id}`);
      keep.current = box.current.scrollHeight - box.current.scrollTop;
      setMsgs((m) => [...d.messages, ...m]); setMore(d.has_more);
    } catch (e) { setError(e.message); }
  }

  async function addFiles(list) {
    const failed = [];
    for (const file of list) {
      if (!/\.(pdf|txt)$/i.test(file.name) || !file.size || file.size > 10485760) {
        failed.push(`${file.name}: use a PDF or TXT up to 10 MB`); continue;
      }
      setUpload(`Reading ${file.name}…`);
      const body = new FormData(); body.append("files", file);
      try { await api(`/chats/${chatId}/documents`, { method: "POST", body }); await loadDocs(); }
      catch (e) { failed.push(`${file.name}: ${e.message}`); }
    }
    setUpload(""); setError(failed.join(". "));
  }

  async function send(e) {
    e.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    const u = `u${Date.now()}`, a = `a${Date.now()}`;
    const patch = (id, fn) => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, ...fn(x) } : x)));
    let finished = false;
    setText(""); setBusy(true); setError(""); stick.current = true;
    setMsgs((m) => [...m, { id: u, role: "user", content: question }, { id: a, role: "assistant", content: "" }]);
    try {
      await ask(chatId, { question, document_ids: picked.length ? picked : null }, (ev) => {
        if (ev.type === "token") patch(a, (x) => ({ content: x.content + ev.content }));
        if (ev.type === "error") throw new Error(ev.content);
        if (ev.type === "done") {
          finished = true;
          patch(u, () => ({ id: ev.user_message_id }));
          patch(a, () => ({ id: ev.assistant_message_id, sources: ev.sources }));
          onTitle(chatId, ev.chat_title);
        }
      });
      if (!finished) throw new Error("The answer was cut off");
    } catch (err) {
      setError(`${err.message}. Your question is back in the box.`); setText(question);
      setMsgs((m) => m.filter((x) => x.id !== u && x.id !== a));
    }
    setBusy(false);
  }

  return (
    <div className="chat" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles([...e.dataTransfer.files]); }}>
      <div className="scroll" ref={box} onScroll={(e) => {
        const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
        <div className="column">
          {more && <button className="ghost" onClick={older}>Load earlier messages</button>}
          {!msgs.length && <section className="conversation-welcome">
            <span className="conversation-spark" aria-hidden="true">✳</span>
            <span className="eyebrow">A FRESH PAGE</span>
            <h2>What would you like to understand?</h2>
            <p>{docs.length ? "Ask a question and we’ll find the most relevant passages in your documents." : "Add a document below, then ask a question to find the details that matter."}</p>
            {docs.length > 0 && <div className="question-starters">
              {["Give me the key takeaways", "What should I pay attention to?", "Summarize this document"].map((question) =>
                <button key={question} type="button" onClick={() => setText(question)}>{question}<span aria-hidden="true">↗</span></button>)}
            </div>}
          </section>}
          {msgs.map((m) => m.role === "user" ? <div key={m.id} className="q">{m.content}</div> : (
            <div key={m.id} className="assistant-row">
              <span className="assistant-mark" aria-hidden="true">M</span>
              <article className="assistant-message">
                <span className="message-label">MARGINALIA</span>
                {m.content ? <Markdown remarkPlugins={[gfm]}>{m.content}</Markdown> : <p className="thinking"><span /> Finding the most relevant passages…</p>}
                {m.sources?.length > 0 && <div className="sources-label">SOURCES</div>}
                {m.sources?.map((s, i) => <details key={i} className="source-card">
                  <summary><span className="source-icon" aria-hidden="true">▤</span><span>{s.filename}<small>Page {s.page_number}</small></span><span className="source-chevron">⌄</span></summary>
                  <blockquote>{s.snippet}</blockquote>
                </details>)}
              </article>
            </div>
          ))}
        </div>
      </div>
      <div className="column composer">
        {error && <p className="error" role="alert">{error}</p>}
        {panel && <div className="docs">
          {!docs.length && <span>No files yet.</span>}
          {docs.map((d) => <div key={d.id}>
            <label><input type="checkbox" disabled={d.status !== "ready"} checked={picked.includes(d.id)}
              onChange={() => setPicked((p) => p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id])} /> {d.filename}
              {d.status !== "ready" && " (not ready)"}</label>
            {d.url && <a href={d.url} target="_blank" rel="noreferrer">Open</a>}
          </div>)}
          <small>Tick files to search only those. None ticked searches all.</small>
        </div>}
        <div className="tools">
          <label className="ghost tool-button"><span aria-hidden="true">＋</span>{upload || "Add documents"}<input type="file" hidden multiple accept=".pdf,.txt" disabled={!!upload}
            onChange={(e) => { addFiles([...e.target.files]); e.target.value = ""; }} /></label>
          <button className={panel ? "ghost tool-button selected" : "ghost tool-button"} onClick={() => setPanel(!panel)} aria-expanded={panel}>
            <span aria-hidden="true">▤</span>{picked.length ? `${picked.length} of ${docs.length} selected` : `Documents · ${docs.length}`}</button>
        </div>
        <form className="message-form" onSubmit={send}>
          <textarea rows="2" aria-label="Your question" placeholder="Ask a question about your documents…" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
          <button className="primary send-button" aria-label="Send question" disabled={busy || !!upload || !text.trim()}>{busy ? "…" : "↑"}</button>
        </form>
        <p className="composer-hint">Answers are based on your documents <span>·</span> Enter to send, Shift + Enter for a new line</p>
      </div>
    </div>
  );
}
