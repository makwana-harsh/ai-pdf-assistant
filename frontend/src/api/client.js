export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "")

const PUBLIC_AUTH_PATHS = new Set(["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"])

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.payload = payload
  }
}

async function parseResponse(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function getErrorMessage(payload, fallback) {
  const detail = payload?.detail
  if (typeof detail === "string") return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(", ") || fallback
  }
  if (detail && typeof detail === "object") return JSON.stringify(detail)
  return payload?.message || fallback
}

async function fetchWithCredentials(path, options) {
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
    })
  } catch (error) {
    if (error.name === "AbortError") throw error
    throw new Error(
      `Unable to reach the API at ${API_BASE_URL}. Check that the backend is running. ${error.message}`,
      { cause: error },
    )
  }
}

function redirectToLogin() {
  if (window.location.pathname !== "/login") window.location.assign("/login")
}

async function refreshSession() {
  let response
  try {
    response = await fetchWithCredentials("/auth/refresh", { method: "POST" })
  } catch (error) {
    redirectToLogin()
    throw error
  }
  if (!response.ok) {
    const payload = await parseResponse(response)
    redirectToLogin()
    throw new ApiError(getErrorMessage(payload, "Your session has expired. Please sign in again."), response.status, payload)
  }
}

async function request(path, options = {}, mayRefresh = true) {
  let response = await fetchWithCredentials(path, options)

  if (response.status === 401 && mayRefresh && !PUBLIC_AUTH_PATHS.has(path)) {
    await refreshSession()
    response = await fetchWithCredentials(path, options)
    if (response.status === 401) redirectToLogin()
  }

  const payload = await parseResponse(response)
  if (!response.ok) {
    throw new ApiError(getErrorMessage(payload, `Request failed (${response.status}).`), response.status, payload)
  }
  return payload
}

function jsonRequest(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }
}

async function ask(chatId, question, documentIds, onToken, signal) {
  const path = `/chats/${encodeURIComponent(chatId)}/ask`
  const options = {
    ...jsonRequest("POST", { question, document_ids: documentIds?.length ? documentIds : null }),
    signal,
  }
  let response = await fetchWithCredentials(path, options)

  if (response.status === 401) {
    await refreshSession()
    response = await fetchWithCredentials(path, options)
    if (response.status === 401) redirectToLogin()
  }

  if (!response.ok) {
    const payload = await parseResponse(response)
    throw new ApiError(getErrorMessage(payload, `Request failed (${response.status}).`), response.status, payload)
  }
  if (!response.body) throw new Error("The streaming response is unavailable.")

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let answer = ""
  let completion = null

  function processEvent(eventText) {
    const data = eventText.split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n")
    if (!data) return

    const event = JSON.parse(data)
    if (event.type === "token") {
      answer += event.content
      onToken?.(event.content, answer)
    } else if (event.type === "error") {
      throw new Error(event.content || "The answer could not be generated.")
    } else if (event.type === "done") {
      completion = event
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() || ""
      events.forEach(processEvent)
      if (done) break
    }
    if (buffer.trim()) processEvent(buffer)
  } finally {
    reader.releaseLock()
  }

  if (!completion) throw new Error("The answer stream ended before completion.")
  return { ...completion, answer }
}

export const api = {
  me: () => request("/auth/me"),
  register: (body) => request("/auth/register", jsonRequest("POST", body)),
  login: (body) => request("/auth/login", jsonRequest("POST", body)),
  refresh: refreshSession,
  logout: () => request("/auth/logout", { method: "POST" }),
  getChats: (limit = 20, offset = 0) =>
    request(`/chats?limit=${limit}&offset=${offset}`),
  createChat: () => request("/chats", { method: "POST" }),
  getChat: (chatId, limit = 20) =>
    request(`/chats/${encodeURIComponent(chatId)}?limit=${limit}`),
  getMessages: (chatId, limit = 20, beforeId) => {
    const query = new URLSearchParams({ limit: String(limit) })
    if (beforeId != null) query.set("before_id", beforeId)
    return request(`/chats/${encodeURIComponent(chatId)}/messages?${query}`)
  },
  updateChat: (chatId, title) =>
    request(`/chats/${encodeURIComponent(chatId)}`, jsonRequest("PATCH", { title })),
  deleteChat: (chatId) =>
    request(`/chats/${encodeURIComponent(chatId)}`, { method: "DELETE" }),
  getDocuments: (chatId) =>
    request(`/chats/${encodeURIComponent(chatId)}/documents`),
  uploadDocuments: (chatId, files) => {
    const body = new FormData()
    files.forEach((file) => body.append("files", file))
    return request(`/chats/${encodeURIComponent(chatId)}/documents`, { method: "POST", body })
  },
  getDocumentChunks: (chatId, documentId) =>
    request(`/chats/${encodeURIComponent(chatId)}/documents/${encodeURIComponent(documentId)}/chunks`),
  ask,
}

