import { useState, useCallback, useRef, useEffect } from "react"
import { api } from "@/lib/api"

export function useChat(chatId) {
  const [messages, setMessages] = useState([])
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)
  const loadingRef = useRef(false)

  const loadMessages = useCallback(async (beforeId, append = false) => {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)
    try {
      const result = await api.listMessages(chatId, beforeId)
      const items = result.messages || result.items || []
      if (append) {
        setMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id))
          const unique = items.filter((m) => !ids.has(m.id))
          return [...unique, ...prev]
        })
      } else {
        setMessages(items)
      }
      setHasMore(result.hasMore ?? result.has_more ?? false)
    } catch (err) {
      setError(err.message)
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }, [chatId])

  const loadOlder = useCallback(() => {
    if (!messages.length || loading) return
    const beforeId = messages[0]?.id
    loadMessages(beforeId, true)
  }, [messages, loading, loadMessages])

  const sendMessage = useCallback(async (text, options = {}) => {
    if (!text.trim() || sending) return
    setSending(true)
    setError(null)

    // Abort any in-flight stream
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const completion = await api.ask(
        chatId,
        { question: text, documentIds: options.documentIds },
        options.onToken,
        controller.signal
      )

      if (completion) {
        setMessages((currentMessages) => [
          ...currentMessages,
          { role: "user", content: text, created_at: new Date().toISOString() },
          {
            role: "assistant",
            content: completion.answer || "",
            sources: completion.sources || [],
            created_at: new Date().toISOString(),
          },
        ])
      }
      return completion
    } catch (err) {
      if (err.name === "AbortError") return
      setError(err.message)
      throw err
    } finally {
      setSending(false)
    }
  }, [chatId, sending])

  const abort = useCallback(() => {
    if (abortRef.current) abortRef.current.abort()
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active && chatId) return loadMessages()
    })
    return () => {
      active = false
      abort()
    }
  }, [chatId, loadMessages, abort])

  return {
    messages,
    hasMore,
    loading,
    sending,
    error,
    loadMessages,
    loadOlder,
    sendMessage,
    abort,
    setMessages,
    setError,
  }
}

export function useScrollAnchor(ref) {
  const [anchorSaved, setAnchorSaved] = useState(false)
  const scrollHeightRef = useRef(0)
  const scrollTopRef = useRef(0)

  const saveAnchor = useCallback(() => {
    if (!ref.current) return
    scrollHeightRef.current = ref.current.scrollHeight
    scrollTopRef.current = ref.current.scrollTop
    setAnchorSaved(true)
  }, [ref])

  const restoreAnchor = useCallback(() => {
    if (!ref.current || !anchorSaved) return
    const delta = ref.current.scrollHeight - scrollHeightRef.current
    ref.current.scrollTop = scrollTopRef.current + delta
  }, [ref, anchorSaved])

  return { saveAnchor, restoreAnchor, anchorSaved }
}
