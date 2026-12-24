const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
let refreshing = null;

// Sends cookies; on 401 refreshes the access token once and retries
export async function request(path, { json, ...opts } = {}) {
  if (json) Object.assign(opts, { body: JSON.stringify(json), headers: { "Content-Type": "application/json" } });
  const send = () => fetch(BASE + path, { credentials: "include", ...opts });
  let res = await send();
  if (res.status === 401 && !["/auth/login", "/auth/refresh"].includes(path)) {
    refreshing ??= fetch(BASE + "/auth/refresh", { method: "POST", credentials: "include" })
      .finally(() => (refreshing = null));
    if ((await refreshing).ok) res = await send();
    else window.dispatchEvent(new Event("signed-out"));
  }
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    throw new Error(Array.isArray(detail) ? detail.map((d) => d.msg).join(". ") : detail || "Request failed");
  }
  return res;
}
export const api = (path, opts) => request(path, opts).then((r) => r.json());

export async function ask(chatId, body, onEvent) {
  const res = await request(`/chats/${chatId}/ask`, { method: "POST", json: body });
  const reader = res.body.getReader(), decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop();
    parts.forEach((p) => p.startsWith("data: ") && onEvent(JSON.parse(p.slice(6))));
  }
}
