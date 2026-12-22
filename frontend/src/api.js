const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function getErrorMessage(payload, fallback) {
  const detail = payload?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map(item => item.msg).filter(Boolean).join(', ') || fallback
  if (detail && typeof detail === 'object') return JSON.stringify(detail)
  return payload?.message || fallback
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

async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {})
  const isFormData = options.body instanceof FormData
  if (options.body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    })
  } catch (error) {
    throw new Error(`Unable to reach the API at ${API_BASE_URL}. Check that the backend is running. ${error.message}`, { cause: error })
  }

  const authRequest = ['/auth/login', '/auth/register', '/auth/logout', '/auth/refresh'].includes(path)
  if (response.status === 401 && retry && !authRequest) {
    const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    }).catch(error => {
      throw new Error(`Unable to refresh your session. ${error.message}`, { cause: error })
    })
    if (refreshResponse.ok) return request(path, options, false)
  }

  const payload = await parseResponse(response)
  if (!response.ok) {
    throw new ApiError(getErrorMessage(payload, `Request failed (${response.status}).`), response.status)
  }
  return payload
}

function jsonBody(value) {
  return JSON.stringify(value)
}

export const api = {
  register: body => request('/auth/register', { method: 'POST', body: jsonBody(body) }),
  login: body => request('/auth/login', { method: 'POST', body: jsonBody(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  getChats: (offset = 0) => request(`/chats?limit=20&offset=${offset}`),
  createChat: () => request('/chats', { method: 'POST' }),
  getChat: chatId => request(`/chats/${chatId}?limit=20`),
  getMessages: (chatId, beforeId) => request(`/chats/${chatId}/messages?limit=20&before_id=${beforeId}`),
  getDocuments: chatId => request(`/chats/${chatId}/documents`),
  updateChat: (chatId, title) => request(`/chats/${chatId}`, { method: 'PATCH', body: jsonBody({ title }) }),
  deleteChat: chatId => request(`/chats/${chatId}`, { method: 'DELETE' }),
  uploadDocuments: (chatId, files) => {
    const body = new FormData()
    files.forEach(file => body.append('files', file))
    return request(`/chats/${chatId}/documents`, { method: 'POST', body })
  },
  ask: async (chatId, question, documentIds, onToken = () => {}) => {
    const path = `/chats/${chatId}/ask`
    const options = { method: 'POST', body: jsonBody({ question, document_ids: documentIds }) }
    const headers = new Headers({ 'Content-Type': 'application/json' })
    let response
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: 'include',
      })
    } catch (error) {
      throw new Error(`Unable to reach the API at ${API_BASE_URL}. Check that the backend is running. ${error.message}`, { cause: error })
    }

    if (response.status === 401) {
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      }).catch(error => {
        throw new Error(`Unable to refresh your session. ${error.message}`, { cause: error })
      })
      if (refreshResponse.ok) {
        response = await fetch(`${API_BASE_URL}${path}`, {
          ...options,
          headers,
          credentials: 'include',
        })
      }
    }

    if (!response.ok) {
      const payload = await parseResponse(response)
      throw new ApiError(getErrorMessage(payload, `Request failed (${response.status}).`), response.status)
    }
    if (!response.body) throw new Error('The streaming response is unavailable.')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let answer = ''
    let displayedAnswer = ''
    let completion

    function processEvent(eventText) {
      const data = eventText.split(/\r?\n/)
        .filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).trimStart())
        .join('\n')
      if (!data) return

      const event = JSON.parse(data)
      if (event.type === 'token') {
        answer += event.content
        const lastWordBoundary = Math.max(answer.lastIndexOf(' '), answer.lastIndexOf('\n'), answer.lastIndexOf('\t'))
        const completeWords = lastWordBoundary >= 0 ? answer.slice(0, lastWordBoundary + 1) : ''
        if (completeWords !== displayedAnswer) {
          displayedAnswer = completeWords
          onToken(event.content, displayedAnswer)
        }
      } else if (event.type === 'error') {
        throw new Error(event.content || 'The answer could not be generated.')
      } else if (event.type === 'done') {
        if (displayedAnswer !== answer) onToken('', answer)
        displayedAnswer = answer
        completion = event
      }
    }

    while (true) {
      const { value, done } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() || ''
      events.forEach(processEvent)
      if (done) break
    }
    if (buffer.trim()) processEvent(buffer)
    if (!completion) throw new Error('The answer stream ended before completion.')
    return { ...completion, answer }
  },
}
