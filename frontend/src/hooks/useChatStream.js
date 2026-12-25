import { useCallback, useEffect, useRef, useState } from "react"
import { api } from "@/api/client"

export function useChatStream(chatId) {
  const controllerRef = useRef(null)
  const [sending, setSending] = useState(false)
  const [streamingText, setStreamingText] = useState("")

  const stop = useCallback(() => {
    controllerRef.current?.abort()
  }, [])

  const send = useCallback(async (question, documentIds) => {
    if (!chatId || !question.trim() || controllerRef.current) return null
    const controller = new AbortController()
    controllerRef.current = controller
    setSending(true)
    setStreamingText("")

    try {
      return await api.ask(
        chatId,
        question,
        documentIds,
        (_token, answer) => setStreamingText(answer),
        controller.signal,
      )
    } catch (error) {
      if (error.name === "AbortError") return null
      throw error
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setSending(false)
        setStreamingText("")
      }
    }
  }, [chatId])

  useEffect(() => () => controllerRef.current?.abort(), [chatId])

  return { sending, streamingText, send, stop }
}
