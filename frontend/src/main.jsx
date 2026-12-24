import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./api";
import Auth from "./Auth";
import Workspace from "./Workspace";
import "./styles.css";

function App() {
  const [user, setUser] = useState(undefined);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("theme", theme); }, [theme]);
  useEffect(() => {
    api("/auth/me").then(setUser).catch(() => setUser(null));
    const out = () => setUser(null);
    addEventListener("signed-out", out);
    return () => removeEventListener("signed-out", out);
  }, []);
  const toggle = <button className="ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
    {theme === "dark" ? "Light" : "Dark"}</button>;
  if (user === undefined) return <p className="center">Loading…</p>;
  return user ? <Workspace user={user} toggle={toggle} onLogout={() => setUser(null)} />
    : <Auth toggle={toggle} onLogin={setUser} />;
}
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
