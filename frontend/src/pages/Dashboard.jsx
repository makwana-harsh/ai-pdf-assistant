import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowDown,
  Check,
  ChevronDown,
  ChevronLeft,
  FilePlus2,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { api } from "@/api/client"
import { useChatStream } from "@/hooks/useChatStream"
import { AiPanel } from "@/components/layout/ai-panel"

const MAX_FILE_SIZE = 10 * 1024 * 1024

function getMonogram(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

function Message({ message, index, onSourceClick, streaming = false }) {
  const isUser = message.role === "user"
  const sources = message.sources || []

  return (
    <motion.article
      className={`message-row${isUser ? " from-user" : ""}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.025, 0.12) }}
      layout
    >
      {!isUser && <div className="assistant-avatar"><Sparkles size={15} /></div>}
      <div className={`message-content${isUser ? " user-message" : " assistant-message"}`}>
        <div className="message-byline">{isUser ? "You" : "Folio AI"}</div>
        <div className="message-prose">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || ""}</ReactMarkdown>
          )}
          {streaming && <span className="streaming-cursor" aria-label="Generating" />}
        </div>
        {!isUser && sources.length > 0 && (
          <div className="message-citations">
            {sources.map((source, sourceIndex) => (
              <button
                className="citation-pill"
                type="button"
                key={`${source.document_id}-${source.page_number}-${sourceIndex}`}
                onClick={() => onSourceClick(sources)}
                title={`${source.filename}${source.page_number ? ` · page ${source.page_number}` : ""}`}
              >
                <span>{source.filename}</span>
                {source.page_number != null && <code>p. {source.page_number}</code>}
              </button>
            ))}
          </div>
        )}
      </div>
      {isUser && <div className="user-avatar"><MessageSquare size={14} /></div>}
    </motion.article>
  )
}

function ChatSidebar({
  user,
  chats,
  activeChatId,
  hasMore,
  loading,
  collapsed,
  mobile,
  onClose,
  onCollapse,
  onCreateChat,
  onSelectChat,
  onLoadMore,
  onRename,
  onDelete,
  onLogout,
}) {
  const [menuChatId, setMenuChatId] = useState(null)
  const [query, setQuery] = useState("")
  const visibleChats = useMemo(
    () => chats.filter((chat) => (chat.title || "New chat").toLowerCase().includes(query.toLowerCase())),
    [chats, query],
  )

  return (
    <aside className={`chat-sidebar${collapsed && !mobile ? " is-collapsed" : ""}${mobile ? " mobile-sidebar" : ""}`}>
      <div className="sidebar-brand">
        <div className="brand-mark"><Sparkles size={17} /></div>
        {(!collapsed || mobile) && <span>folio<span className="brand-period">.</span></span>}
        {!mobile && (
          <button className="icon-button sidebar-collapse" type="button" onClick={onCollapse} aria-label={collapsed ? "Expand chats sidebar" : "Collapse chats sidebar"}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
        {mobile && <button className="icon-button mobile-close" type="button" onClick={onClose} aria-label="Close chats"><X size={18} /></button>}
      </div>

      <div className="sidebar-main">
        <button className={`new-chat-button${collapsed && !mobile ? " icon-only" : ""}`} type="button" onClick={() => { onCreateChat(); if (mobile) onClose() }} disabled={loading} title="New chat">
          <Plus size={17} />
          {(!collapsed || mobile) && <span>New chat</span>}
        </button>

        {(!collapsed || mobile) && (
          <div className="chat-search">
            <MessageSquare size={15} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chats" aria-label="Search chats" />
          </div>
        )}

        <div className="chat-list-heading">
          {(!collapsed || mobile) && <span>Recent chats</span>}
          <span className="chat-total">{chats.length}</span>
        </div>
        <nav className="chat-list" aria-label="Conversations">
          <AnimatePresence initial={false}>
            {visibleChats.map((chat) => (
              <motion.div className={`chat-list-item${chat.id === activeChatId ? " is-active" : ""}`} key={chat.id} layout initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <button
                  className="chat-select"
                  type="button"
                  onClick={() => { onSelectChat(chat.id); if (mobile) onClose() }}
                  title={chat.title || "New chat"}
                >
                  <MessageSquare size={16} />
                  {(!collapsed || mobile) && <span>{chat.title || "New chat"}</span>}
                </button>
                {(!collapsed || mobile) && (
                  <button
                    className="chat-options"
                    type="button"
                    onClick={() => setMenuChatId((current) => current === chat.id ? null : chat.id)}
                    aria-label={`Options for ${chat.title || "chat"}`}
                    aria-expanded={menuChatId === chat.id}
                  >
                    <MoreHorizontal size={17} />
                  </button>
                )}
                {menuChatId === chat.id && (
                  <div className="chat-menu">
                    <button type="button" onClick={() => { onRename(chat); setMenuChatId(null) }}>Rename</button>
                    <button type="button" className="danger-menu-item" onClick={() => { onDelete(chat); setMenuChatId(null) }}>Delete chat</button>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {visibleChats.length === 0 && <p className="sidebar-empty">{query ? "No matching chats" : "Your chats will appear here."}</p>}
          {hasMore && !collapsed && (
            <button className="load-chats-button" type="button" onClick={onLoadMore} disabled={loading}>
              {loading ? "Loading…" : "Load more chats"}
            </button>
          )}
        </nav>
      </div>

      <div className="account-footer">
        <div className="account-monogram">{getMonogram(user?.name)}</div>
        {(!collapsed || mobile) && (
          <>
            <div className="account-details">
              <strong>{user?.name || "Account"}</strong>
              <span>@{user?.username || "user"}</span>
            </div>
            <button className="logout-button" type="button" onClick={onLogout} title="Log out">
              <LogOut size={16} /><span>Logout</span>
            </button>
          </>
        )}
      </div>
    </aside>
  )
}

export function Dashboard({ user, onLogout }) {
  const [chats, setChats] = useState([])
  const [activeChatId, setActiveChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [documents, setDocuments] = useState([])
  const [selectedDocumentIds, setSelectedDocumentIds] = useState([])
  const [messagesHaveMore, setMessagesHaveMore] = useState(false)
  const [chatsHaveMore, setChatsHaveMore] = useState(false)
  const [question, setQuestion] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)
  const [latestSources, setLatestSources] = useState([])
  const [chunkDocumentId, setChunkDocumentId] = useState(null)
  const [chunks, setChunks] = useState([])
  const [chunksLoading, setChunksLoading] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 1023px)").matches)
  const listRef = useRef(null)
  const preserveScrollRef = useRef(null)
  const loadRequestRef = useRef(0)
  const { sending, streamingText, send, stop } = useChatStream(activeChatId)

  const activeChat = useMemo(() => chats.find((chat) => chat.id === activeChatId) || null, [chats, activeChatId])
  const readyDocuments = useMemo(() => documents.filter((document) => document.status === "ready"), [documents])

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)")
    const onChange = (event) => setIsMobile(event.matches)
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    api.getChats(20, 0)
      .then((result) => {
        if (cancelled) return
        const nextChats = result.chats || []
        setChats(nextChats)
        setChatsHaveMore(Boolean(result.has_more))
        if (nextChats.length) {
          setLoadingChat(true)
          setActiveChatId(nextChats[0].id)
        }
      })
      .catch((requestError) => { if (!cancelled) setError(requestError.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (activeChatId == null) return undefined

    const requestId = ++loadRequestRef.current
    Promise.all([api.getChat(activeChatId), api.getDocuments(activeChatId)])
      .then(([chatResult, docs]) => {
        if (requestId !== loadRequestRef.current) return
        setMessages(chatResult.messages || [])
        setMessagesHaveMore(Boolean(chatResult.has_more))
        setDocuments(docs || [])
        const latestAnswer = [...(chatResult.messages || [])].reverse().find((message) => message.role === "assistant" && message.sources?.length)
        setLatestSources(latestAnswer?.sources || [])
      })
      .catch((requestError) => { if (requestId === loadRequestRef.current) setError(requestError.message) })
      .finally(() => { if (requestId === loadRequestRef.current) setLoadingChat(false) })
    return () => { loadRequestRef.current += 1 }
  }, [activeChatId])

  useLayoutEffect(() => {
    const container = listRef.current
    if (!container) return
    if (preserveScrollRef.current) {
      const { height, top } = preserveScrollRef.current
      container.scrollTop = top + container.scrollHeight - height
      preserveScrollRef.current = null
    } else {
      container.scrollTop = container.scrollHeight
    }
  }, [messages, streamingText])

  const createChat = async () => {
    setError("")
    try {
      const chat = await api.createChat()
      setChats((current) => [chat, ...current.filter((item) => item.id !== chat.id)])
      setActiveChatId(chat.id)
      setQuestion("")
      setMessages([])
      setDocuments([])
      setSelectedDocumentIds([])
      setLatestSources([])
      setMessagesHaveMore(false)
      setLoadingChat(true)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const createMobileChat = () => {
    void createChat()
    setMobileSidebarOpen(false)
  }

  const selectChat = (chatId) => {
    if (chatId !== activeChatId) {
      stop()
      setActiveChatId(chatId)
      setQuestion("")
      setMessages([])
      setDocuments([])
      setSelectedDocumentIds([])
      setLatestSources([])
      setChunkDocumentId(null)
      setMessagesHaveMore(false)
      setLoadingChat(true)
    }
  }

  const loadMoreChats = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const result = await api.getChats(20, chats.length)
      setChats((current) => {
        const ids = new Set(current.map((chat) => chat.id))
        return [...current, ...(result.chats || []).filter((chat) => !ids.has(chat.id))]
      })
      setChatsHaveMore(Boolean(result.has_more))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingMore(false)
    }
  }

  const loadOlderMessages = async () => {
    if (!activeChatId || !messages.length || loadingOlder) return
    setLoadingOlder(true)
    const container = listRef.current
    preserveScrollRef.current = container ? { height: container.scrollHeight, top: container.scrollTop } : null
    try {
      const result = await api.getMessages(activeChatId, 20, messages[0].id)
      setMessages((current) => {
        const ids = new Set(current.map((message) => message.id))
        return [...(result.messages || []).filter((message) => !ids.has(message.id)), ...current]
      })
      setMessagesHaveMore(Boolean(result.has_more))
    } catch (requestError) {
      preserveScrollRef.current = null
      setError(requestError.message)
    } finally {
      setLoadingOlder(false)
    }
  }

  const uploadFiles = async (files) => {
    if (!files.length || uploading) return
    if (!activeChatId) {
      setError("Create a chat before uploading documents.")
      return
    }
    const invalidFile = files.find((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase()
      return !["pdf", "txt"].includes(extension) || file.size === 0 || file.size > MAX_FILE_SIZE
    })
    if (invalidFile) {
      const extension = invalidFile.name.split(".").pop()?.toLowerCase()
      setError(!["pdf", "txt"].includes(extension)
        ? "Only PDF and TXT files are supported."
        : `${invalidFile.name} must be between 1 byte and 10 MB.`)
      return
    }
    setError("")
    setUploading(true)
    try {
      await api.uploadDocuments(activeChatId, files)
      setDocuments(await api.getDocuments(activeChatId))
    } catch (requestError) {
      setError(requestError.message)
      try {
        setDocuments(await api.getDocuments(activeChatId))
      } catch (refreshError) {
        setError(`${requestError.message} Could not refresh documents: ${refreshError.message}`)
      }
    } finally {
      setUploading(false)
    }
  }

  const sendQuestion = async (prompt = question) => {
    const text = prompt.trim()
    if (!text || !activeChatId || sending) return
    if (!readyDocuments.length) {
      setError("Upload a PDF or text file before asking a question.")
      return
    }
    setError("")
    setQuestion("")
    try {
      const completion = await send(text, selectedDocumentIds)
      if (!completion) return
      setMessages((current) => [
        ...current,
        { id: completion.user_message_id, role: "user", content: text, created_at: new Date().toISOString() },
        {
          id: completion.assistant_message_id,
          role: "assistant",
          content: completion.answer || "",
          sources: completion.sources || [],
          created_at: new Date().toISOString(),
        },
      ])
      setLatestSources(completion.sources || [])
      setChats((current) => current.map((chat) => chat.id === activeChatId
        ? { ...chat, title: completion.chat_title || chat.title, updated_at: new Date().toISOString() }
        : chat))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const renameChat = async (chat) => {
    const title = window.prompt("Rename chat", chat.title || "")
    if (title == null || !title.trim()) return
    try {
      const updated = await api.updateChat(chat.id, title.trim())
      setChats((current) => current.map((item) => item.id === chat.id ? updated : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const deleteChat = async (chat) => {
    if (!window.confirm(`Delete "${chat.title || "this chat"}"?`)) return
    try {
      await api.deleteChat(chat.id)
      const remaining = chats.filter((item) => item.id !== chat.id)
      setChats(remaining)
      if (chat.id === activeChatId) {
        setMessages([])
        setDocuments([])
        setSelectedDocumentIds([])
        setLatestSources([])
        setMessagesHaveMore(false)
        setLoadingChat(Boolean(remaining[0]))
        setActiveChatId(remaining[0]?.id ?? null)
      }
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const toggleDocument = (documentId) => {
    setSelectedDocumentIds((current) => current.includes(documentId)
      ? current.filter((id) => id !== documentId)
      : [...current, documentId])
  }

  const openChunks = useCallback(async (documentId) => {
    setChunkDocumentId(documentId)
    setChunks([])
    if (documentId == null || !activeChatId) return
    setChunksLoading(true)
    try {
      setChunks(await api.getDocumentChunks(activeChatId, documentId))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setChunksLoading(false)
    }
  }, [activeChatId])

  const showSources = (sources) => {
    setLatestSources(sources)
    if (isMobile) setMobilePanelOpen(true)
  }

  return (
    <div className="workspace">
      {isMobile && (mobileSidebarOpen || mobilePanelOpen) && (
        <button className="sheet-backdrop" type="button" aria-label="Close panel" onClick={() => { setMobileSidebarOpen(false); setMobilePanelOpen(false) }} />
      )}

      {!isMobile && (
        <ChatSidebar
          user={user}
          chats={chats}
          activeChatId={activeChatId}
          hasMore={chatsHaveMore}
          loading={loadingMore}
          collapsed={sidebarCollapsed}
          onCollapse={() => setSidebarCollapsed((value) => !value)}
          onCreateChat={createChat}
          onSelectChat={selectChat}
          onLoadMore={loadMoreChats}
          onRename={renameChat}
          onDelete={deleteChat}
          onLogout={onLogout}
        />
      )}

      {isMobile && mobileSidebarOpen && (
        <ChatSidebar
          user={user}
          chats={chats}
          activeChatId={activeChatId}
          hasMore={chatsHaveMore}
          loading={loadingMore}
          collapsed={false}
          mobile
          onClose={() => setMobileSidebarOpen(false)}
          onCreateChat={createMobileChat}
          onSelectChat={selectChat}
          onLoadMore={loadMoreChats}
          onRename={renameChat}
          onDelete={deleteChat}
          onLogout={onLogout}
        />
      )}

      <main className="chat-stage">
        <header className="topbar">
          <button
            className="icon-button topbar-control"
            type="button"
            onClick={() => isMobile ? setMobileSidebarOpen(true) : setSidebarCollapsed((value) => !value)}
            aria-label={isMobile ? "Open chats" : sidebarCollapsed ? "Expand chats sidebar" : "Collapse chats sidebar"}
          >
            {isMobile ? <Menu size={19} /> : sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <div className="topbar-chat">
            <div className="topbar-mark"><Sparkles size={15} /></div>
            <div className="topbar-title">
              <span className="eyebrow">{activeChat ? "Document workspace" : "Your AI workspace"}</span>
              <strong>{activeChat?.title || "New conversation"}</strong>
            </div>
            {activeChat && readyDocuments.length > 0 && (
              <span className="scope-pill"><span />{readyDocuments.length} documents</span>
            )}
          </div>
          <button
            className="icon-button topbar-control ai-toggle"
            type="button"
            onClick={() => isMobile ? setMobilePanelOpen(true) : setPanelOpen((value) => !value)}
            aria-label={isMobile ? "Open AI panel" : panelOpen ? "Hide AI panel" : "Show AI panel"}
          >
            {isMobile ? <Sparkles size={18} /> : <ChevronLeft size={18} className={panelOpen ? "" : "flip-icon"} />}
          </button>
        </header>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button>
          </div>
        )}

        <div className="conversation">
          <div className="message-scroll" ref={listRef}>
            {!activeChat ? (
              <section className="welcome-state">
                <div className="welcome-icon"><Sparkles size={25} /></div>
                <span className="eyebrow">Your documents, understood</span>
                <h1>What would you like to explore?</h1>
                <p>Create a chat, add your PDF or TXT files, then ask questions grounded in your sources.</p>
                <button className="primary-button welcome-button" type="button" onClick={createChat} disabled={loading}>
                  <Plus size={17} /> Start a new chat
                </button>
              </section>
            ) : loadingChat ? (
              <div className="center-loading"><span className="loading-spinner" /> Loading conversation…</div>
            ) : messages.length === 0 && !sending ? (
              <section className="welcome-state">
                <div className="welcome-icon"><FilePlus2 size={24} /></div>
                <span className="eyebrow">A fresh conversation</span>
                <h1>Bring your documents into focus.</h1>
                <p>Upload one or more PDFs or text files from the AI context panel, then start asking away.</p>
                <button
                  className="secondary-button welcome-button"
                  type="button"
                  onClick={() => isMobile ? setMobilePanelOpen(true) : setPanelOpen(true)}
                >
                  <Plus size={16} /> Add documents
                </button>
              </section>
            ) : (
              <div className="message-thread">
                {messagesHaveMore && (
                  <button className="load-older-button" type="button" disabled={loadingOlder} onClick={loadOlderMessages}>
                    {loadingOlder ? <span className="loading-spinner small-spinner" /> : <ArrowDown size={14} className="up-arrow" />}
                    {loadingOlder ? "Loading earlier messages…" : "Load earlier messages"}
                  </button>
                )}
                {messages.map((message, index) => (
                  <Message
                    key={message.id || `${message.role}-${message.created_at}-${index}`}
                    message={message}
                    index={index}
                    onSourceClick={showSources}
                  />
                ))}
                {sending && (
                  <Message message={{ role: "assistant", content: streamingText, sources: [] }} index={messages.length} onSourceClick={showSources} streaming />
                )}
                <div className="scroll-end" />
              </div>
            )}
          </div>

          <div className="composer-wrap">
            {readyDocuments.length > 0 && (
              <div className="composer-scope">
                <span className="scope-indicator"><Check size={12} /></span>
                {selectedDocumentIds.length
                  ? `${selectedDocumentIds.length} of ${readyDocuments.length} files selected`
                  : `All ${readyDocuments.length} ${readyDocuments.length === 1 ? "file" : "files"} in scope`}
                <button type="button" onClick={() => isMobile ? setMobilePanelOpen(true) : setPanelOpen(true)}>
                  Change scope <ChevronDown size={13} />
                </button>
              </div>
            )}
            <form className="composer" onSubmit={(event) => { event.preventDefault(); sendQuestion() }}>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    sendQuestion()
                  }
                }}
                placeholder={readyDocuments.length ? "Ask a question about your documents…" : "Add a document to start a conversation…"}
                rows={2}
                disabled={!activeChat || sending || !readyDocuments.length}
                aria-label="Message"
              />
              <div className="composer-footer">
                <span><Sparkles size={13} /> Answers grounded in your sources</span>
                {sending ? (
                  <button className="stop-button" type="button" onClick={stop} aria-label="Stop generating">
                    <Square size={14} fill="currentColor" /> Stop
                  </button>
                ) : (
                  <button className="send-button" type="submit" disabled={!question.trim() || !activeChat || !readyDocuments.length} aria-label="Send message">
                    <Send size={16} />
                  </button>
                )}
              </div>
            </form>
            <p className="composer-disclaimer">AI can make mistakes. Verify important details in the cited documents.</p>
          </div>
        </div>
      </main>

      {!isMobile && panelOpen && (
        <AiPanel
          activeChat={activeChat}
          documents={documents}
          selectedDocumentIds={selectedDocumentIds}
          sources={latestSources}
          chunks={chunks}
          chunksFor={chunkDocumentId}
          chunksLoading={chunksLoading}
          sending={sending}
          onToggleDocument={toggleDocument}
          onUpload={uploadFiles}
          onAsk={sendQuestion}
          onOpenChunks={openChunks}
          onClose={() => setPanelOpen(false)}
          uploading={uploading}
        />
      )}

      {isMobile && mobilePanelOpen && (
        <AiPanel
          activeChat={activeChat}
          documents={documents}
          selectedDocumentIds={selectedDocumentIds}
          sources={latestSources}
          chunks={chunks}
          chunksFor={chunkDocumentId}
          chunksLoading={chunksLoading}
          sending={sending}
          onToggleDocument={toggleDocument}
          onUpload={uploadFiles}
          onAsk={sendQuestion}
          onOpenChunks={openChunks}
          onClose={() => setMobilePanelOpen(false)}
          uploading={uploading}
        />
      )}
    </div>
  )
}
