import { useState } from "react";
import { api } from "./api";

export default function Auth({ onLogin, toggle }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    setBusy(true); setError("");
    try {
      if (signup) await api("/auth/register", { method: "POST", json: f });
      const id = f.username.trim();
      onLogin((await api("/auth/login", { method: "POST", json: { username: id, password: f.password } })).user);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  return (
    <main className="auth">
      <section className="auth-story">
        <a className="brand auth-brand" href="#" onClick={(e) => e.preventDefault()}>
          <span className="brand-mark" aria-hidden="true">M</span>
          <span><strong>Marginalia</strong><small>Document workspace</small></span>
        </a>
        <span className="eyebrow"><span className="eyebrow-dot" /> YOUR DOCUMENTS, IN CONVERSATION</span>
        <h1>Clarity is closer<br />than you <em>think.</em></h1>
        <p>Turn your documents into a conversation. Find the important details, explore new ideas, and always know where an answer came from.</p>
        <div className="auth-points"><span><i>✓</i> Answers grounded in your files</span><span><i>✓</i> Sources you can verify</span></div>
        <div className="auth-quote"><span>“</span><p>Less searching through pages.<br />More understanding what matters.</p></div>
      </section>
      <div className="auth-card">
        <span className="auth-card-kicker">{signup ? "GET STARTED" : "WELCOME BACK"}</span>
        <form onSubmit={submit} key={String(signup)}>
          <h2>{signup ? "Create your account" : "Sign in to your space"}</h2>
          <p className="auth-form-intro">{signup ? "A thoughtful place for everything you read." : "Pick up where your reading left off."}</p>
          {signup && <><label>Name<input name="name" autoComplete="name" placeholder="Your name" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label></>}
          <label>{signup ? "Username" : "Username or email"}
            <input name="username" autoComplete={signup ? "username" : "username"} placeholder={signup ? "Choose a username" : "Enter your username or email"} required {...(signup && { pattern: "[a-zA-Z0-9_]{3,30}", title: "3–30 letters, numbers or _" })} /></label>
          <label>Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "At least 8 characters" : "Enter your password"} required minLength={signup ? 8 : 1} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary auth-submit" disabled={busy}>{busy ? "Please wait…" : signup ? "Create your account" : "Sign in"}<span aria-hidden="true">→</span></button>
          <div className="auth-switch"><span>{signup ? "Already have an account?" : "New to Marginalia?"}</span>
            <button type="button" className="text-button" onClick={() => { setSignup(!signup); setError(""); }}>
              {signup ? "Sign in" : "Create an account"}</button>
          </div>
        </form>
        <p className="auth-privacy"><span aria-hidden="true">✦</span> A private space for your documents</p>
      </div>
      <div className="corner">{toggle}</div>
    </main>
  );
}
