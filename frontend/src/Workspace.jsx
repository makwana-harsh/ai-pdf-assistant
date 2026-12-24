import { useEffect, useState } from "react";
import { api } from "./api";
import Conversation from "./Conversation";

export default function Workspace({ user, toggle, onLogout }) {
  const [chats, setChats] = useState([]);
  const [more, setMore] = useState(false);
  const [active, setActive] = useState(null);
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const [edit, setEdit] = useState(null); // {id, title, remove}
  const [error, setError] = useState("");
  const run = (fn) => async (...a) => { setError(""); try { await fn(...a); } catch (e) { setError(e.message); } };

  const load = run(async (offset) => {
    const d = await api(`/chats?limit=20&offset=${offset}`);
    setChats((c) => offset ? [...c, ...d.chats.filter((x) => !c.some((y) => y.id === x.id))] : d.chats);
    setMore(d.has_more);
  });
  useEffect(() => { load(0); }, []);

  const open = (id) => { setActive(id); setMenu(false); };
  const create = run(async () => { const c = await api("/chats", { method: "POST" }); setChats((l) => [c, ...l]); open(c.id); });
  const rename = run(async (e) => {
    e.preventDefault();
    const c = await api(`/chats/${edit.id}`, { method: "PATCH", json: { title: edit.title } });
    setChats((l) => l.map((x) => (x.id === c.id ? c : x))); setEdit(null);
  });
  const remove = run(async (id) => {
    await api(`/chats/${id}`, { method: "DELETE" });
    setChats((l) => l.filter((x) => x.id !== id)); setEdit(null);
    if (active === id) setActive(null);
  });
  const bump = (id, title) => setChats((l) => {
    const c = l.find((x) => x.id === id);
    return c ? [{ ...c, title }, ...l.filter((x) => x.id !== id)] : l;
  });
  const logout = run(async () => { await api("/auth/logout", { method: "POST" }); onLogout(); });

  return (
    <div className="app">
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={menu ? "side open" : "side"}>
        <a className="brand" href="#" onClick={(e) => e.preventDefault()}>
          <span className="brand-mark" aria-hidden="true">M</span>
          <span><strong>Marginalia</strong><small>Document workspace</small></span>
        </a>
        <button className="primary new-chat" onClick={create}><span aria-hidden="true">＋</span> New conversation</button>
        <nav className="chat-list" aria-label="Conversations">
          <p className="section-label">Recent conversations</p>
          {chats.map((c) => edit?.id !== c.id ? (
            <div key={c.id} className={c.id === active ? "row on" : "row"}>
              <button className="title" onClick={() => open(c.id)}>{c.title}</button>
              <button className="row-action" aria-label="Rename chat" title="Rename chat" onClick={() => setEdit({ id: c.id, title: c.title })}>✎</button>
              <button className="row-action" aria-label="Delete chat" title="Delete chat" onClick={() => setEdit({ id: c.id, remove: true })}>✕</button>
            </div>
          ) : edit.remove ? (
            <div key={c.id} className="row confirm">Delete chat and its files?
              <button className="error" onClick={() => remove(c.id)}>Delete</button>
              <button onClick={() => setEdit(null)}>Keep</button></div>
          ) : (
            <form key={c.id} className="row" onSubmit={rename}>
              <input autoFocus required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                onKeyDown={(e) => e.key === "Escape" && setEdit(null)} />
              <button>Save</button>
            </form>
          ))}
          {more && <button className="ghost" onClick={() => load(chats.length)}>Show older chats</button>}
        </nav>
        {error && <p className="error">{error}</p>}
        <div className="side-note"><span className="side-note-icon" aria-hidden="true">✦</span>
          <span><strong>Your private reading room</strong><small>Ask questions across your files.</small></span>
        </div>
      </aside>
      <main>
        <header>
          <button className="ghost only-mobile" onClick={() => setMenu(true)} aria-label="Open conversations">☰</button>
          <div className="header-title">
            <small>YOUR WORKSPACE</small>
            <strong>{chats.find((c) => c.id === active)?.title || "Reading room"}</strong>
          </div>
          {toggle}
          <button className="avatar" aria-label="Account" aria-expanded={profile} onClick={() => setProfile(!profile)}>
            {user.name.trim()[0]?.toUpperCase()}</button>
          {profile && <div className="pop"><strong>{user.name}</strong><span>@{user.username}</span><span>{user.email}</span>
            <button className="ghost" onClick={logout}>Sign out</button></div>}
        </header>
        {active ? <Conversation key={active} chatId={active} onTitle={bump} />
          : <div className="welcome">
              <div className="welcome-copy">
                <span className="eyebrow"><span className="eyebrow-dot" /> YOUR DOCUMENTS, IN CONVERSATION</span>
                <h1>Make sense of<br /><em>what you read.</em></h1>
                <p>Bring your PDFs and notes together. Ask a question, find the detail, and get answers grounded in your own documents.</p>
                <button className="primary welcome-action" onClick={create}>Start a conversation <span aria-hidden="true">→</span></button>
                <div className="welcome-meta"><span>✦</span> Answers with page-level sources</div>
              </div>
              <div className="welcome-art" aria-hidden="true">
                <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
                <div className="paper paper-back"><span /><span /><span /></div>
                <div className="paper paper-front">
                  <span className="paper-kicker">FIELD NOTES · 2025</span>
                  <strong>The art of<br />finding clarity</strong>
                  <span className="paper-rule" /><span /><span /><span className="paper-short" />
                  <i>“Good questions<br />make the page come alive.”</i>
                </div>
                <div className="art-caption"><span className="caption-dot" /> YOUR IDEAS, IN CONTEXT</div>
              </div>
            </div>}
      </main>
    </div>
  );
}
