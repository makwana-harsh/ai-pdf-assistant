import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, ApiError } from './api.js'

const MAX_FILE_SIZE = 10 * 1024 * 1024

function Icon({ name, size = 18, strokeWidth = 1.8, ...props }) {
  const shared = {
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeWidth,
  }

  const paths = {
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h7" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m7 10 5 5 5-5" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    document: <><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M13 2v7h7M8 14h8M8 18h6" /></>,
    fileText: <><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M13 2v7h7M8 14h8M8 18h6" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    message: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" /></>,
    warning: <><path d="M10.3 3.9 2.5 17.4A1.8 1.8 0 0 0 4.1 20h15.8a1.8 1.8 0 0 0 1.6-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /></>,
  }

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...shared} {...props}>
      {paths[name] || paths.document}
    </svg>
  )
}

function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? ' brand-compact' : ''}`} href="/" aria-label="Folio home">
      <span className="brand-mark">
        <Icon name="book" size={19} strokeWidth={2} />
      </span>
      {!compact && <span className="brand-name">folio<span>.</span></span>}
    </a>
  )
}

function Avatar({ user, small = false }) {
  const initials = (user?.name || user?.email || 'U').trim().slice(0, 1).toUpperCase()
  return <span className={`avatar${small ? ' avatar-small' : ''}`} aria-hidden="true">{initials}</span>
}

function ErrorBanner({ children, onDismiss }) {
  if (!children) return null
  return (
    <div className="error-banner" role="alert">
      <Icon name="warning" size={17} />
      <span>{children}</span>
      {onDismiss && <button className="icon-button banner-close" type="button" onClick={onDismiss} aria-label="Dismiss error"><Icon name="close" size={16} /></button>}
    </div>
  )
}

function AuthPage({ mode, onNavigate, onAuthenticated, notice, authError }) {
  const isRegister = mode === 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) {
        await api.register(form)
        onNavigate('/login', { notice: 'Your account is ready. Sign in to get started.' })
      } else {
        const result = await api.login({ email: form.email, password: form.password })
        onAuthenticated(result.user)
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-story-top"><Brand /></div>
        <div className="auth-story-content">
          <span className="eyebrow"><span className="eyebrow-dot" /> YOUR DOCUMENTS, IN CONVERSATION</span>
          <h1>Make sense of<br />what you <em>keep.</em></h1>
          <p>Bring your PDFs and notes together. Ask better questions, find the details that matter, and keep the answers close to their sources.</p>
          <div className="auth-note">
            <div className="auth-note-icon"><Icon name="document" size={19} /></div>
            <div><strong>A quieter way to research</strong><span>Answers grounded in the files you choose.</span></div>
            <Icon name="arrow" size={16} className="auth-note-arrow" />
          </div>
        </div>
        <div className="auth-story-footer"><span>Thoughtful tools for the things you read.</span><span>© 2026 Folio</span></div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="auth-kicker">{isRegister ? 'A PLACE FOR YOUR READING' : 'WELCOME BACK'}</span>
            <h2>{isRegister ? 'Create your account' : 'Good to see you again.'}</h2>
            <p>{isRegister ? 'Start a workspace for the documents you want to understand.' : 'Sign in to pick up where you left off.'}</p>
          </div>
          {notice && <div className="success-banner"><Icon name="check" size={17} />{notice}</div>}
          <ErrorBanner>{authError}</ErrorBanner>
          <ErrorBanner>{error}</ErrorBanner>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="field">
                <span>Your name</span>
                <input autoComplete="name" name="name" placeholder="e.g. Alex Morgan" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input autoComplete="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required />
            </label>
            <label className="field">
              <span>Password</span>
              <input autoComplete={isRegister ? 'new-password' : 'current-password'} name="password" type="password" placeholder={isRegister ? 'Choose a password' : 'Your password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required />
            </label>
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? <span className="spinner" /> : null}
              {busy ? (isRegister ? 'Creating account…' : 'Signing in…') : (isRegister ? 'Create account' : 'Sign in')}
              {!busy && <Icon name="arrow" size={16} />}
            </button>
          </form>
          <div className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to Folio?'}
            <button type="button" onClick={() => onNavigate(isRegister ? '/login' : '/register')}>{isRegister ? 'Sign in' : 'Create an account'}</button>
          </div>
          <p className="auth-privacy">Your workspace is personal. Your documents stay yours.</p>
        </div>
      </section>
    </main>
  )
}

function ChatRow({ chat, active, onClick }) {
  return (
    <button className={`chat-row${active ? ' is-active' : ''}`} type="button" onClick={onClick} title={chat.title}>
      <Icon name="message" size={16} />
      <span>{chat.title || 'New conversation'}</span>
    </button>
  )
}

function DocumentRow({ document, selected, onToggle }) {
  const extension = document.filename?.split('.').pop()?.toLowerCase()
  return (
    <label className={`document-row${selected ? ' is-selected' : ''}`}>
      <span className={`file-type ${extension === 'pdf' ? 'file-pdf' : 'file-text'}`}>{extension === 'pdf' ? 'PDF' : 'TXT'}</span>
      <span className="document-name" title={document.filename}>{document.filename}</span>
      {document.status === 'ready' && <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Use ${document.filename} as a source`} />}
      {document.status !== 'ready' && <span className="document-status">{document.status}</span>}
    </label>
  )
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  return (
    <article className={`message message-${isUser ? 'user' : 'assistant'}`}>
      {!isUser && <div className="assistant-avatar"><Icon name="sparkle" size={16} /></div>}
      <div className="message-body">
        {!isUser && <span className="message-label">Folio</span>}
        <div className="message-content">{message.content}</div>
        {message.sources?.length > 0 && (
          <div className="message-sources">
            <span>From your documents</span>
            <div>{message.sources.map((source, index) => (
              <span className="source-citation" key={`${source.document_id}-${source.page_number}-${index}`}>
                <Icon name="document" size={13} />
                {source.filename}{source.page_number ? ` · p. ${source.page_number}` : ''}
              </span>
            ))}</div>
          </div>
        )}
      </div>
    </article>
  )
}

function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

function Dashboard({ user, onLogout }) {
  const [chats, setChats] = useState([])
  const [chatsHaveMore, setChatsHaveMore] = useState(false)
  const [activeChatId, setActiveChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messagesHaveMore, setMessagesHaveMore] = useState(false)
  const [documents, setDocuments] = useState([])
  const [selectedDocuments, setSelectedDocuments] = useState(new Set())
  const [question, setQuestion] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [loadingMoreChats, setLoadingMoreChats] = useState(false)
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [sourceNotice, setSourceNotice] = useState('')
  const fileInputRef = useRef(null)
  const messageEndRef = useRef(null)
  const chatRequestId = useRef(0)

  const activeChat = useMemo(() => chats.find(chat => chat.id === activeChatId) || null, [chats, activeChatId])
  const readyDocuments = useMemo(() => documents.filter(document => document.status === 'ready'), [documents])

  useEffect(() => {
    let cancelled = false
    api.getChats(0)
      .then(result => {
        if (cancelled) return
        setChats(result.chats || [])
        setChatsHaveMore(result.has_more)
        if (result.chats?.length) {
          setLoadingChat(true)
          setActiveChatId(current => current ?? result.chats[0].id)
        }
      })
      .catch(requestError => { if (!cancelled) setError(requestError.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (activeChatId == null) return
    const requestId = ++chatRequestId.current
    Promise.all([api.getChat(activeChatId), api.getDocuments(activeChatId)])
      .then(([chatResult, docResult]) => {
        if (requestId !== chatRequestId.current) return
        setMessages(chatResult.messages || [])
        setMessagesHaveMore(chatResult.has_more)
        setDocuments(docResult || [])
        setSelectedDocuments(new Set((docResult || []).filter(doc => doc.status === 'ready').map(doc => doc.id)))
      })
      .catch(requestError => {
        if (requestId === chatRequestId.current) setError(requestError.message)
      })
      .finally(() => {
        if (requestId === chatRequestId.current) setLoadingChat(false)
      })
  }, [activeChatId])

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  function selectChat(chatId) {
    if (chatId !== activeChatId) {
      setMessages([])
      setDocuments([])
      setSelectedDocuments(new Set())
      setLoadingChat(true)
      setError('')
      setActiveChatId(chatId)
    }
    setSidebarOpen(false)
  }

  async function createChat() {
    setError('')
    try {
      const chat = await api.createChat()
      setChats(current => [chat, ...current.filter(item => item.id !== chat.id)])
      selectChat(chat.id)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function loadMoreChats() {
    if (loadingMoreChats) return
    setLoadingMoreChats(true)
    try {
      const result = await api.getChats(chats.length)
      setChats(current => [...current, ...(result.chats || []).filter(chat => !current.some(item => item.id === chat.id))])
      setChatsHaveMore(result.has_more)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingMoreChats(false)
    }
  }

  async function loadOlderMessages() {
    if (!activeChatId || !messages.length || loadingOlderMessages) return
    setLoadingOlderMessages(true)
    try {
      const result = await api.getMessages(activeChatId, messages[0].id)
      setMessages(current => [...result.messages, ...current])
      setMessagesHaveMore(result.has_more)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingOlderMessages(false)
    }
  }

  async function uploadFiles(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setError('')
    if (!activeChatId) {
      setError('Start a conversation before adding documents.')
      return
    }
    const invalid = files.find(file => {
      const extension = file.name.split('.').pop()?.toLowerCase()
      return !['pdf', 'txt'].includes(extension) || file.size === 0 || file.size > MAX_FILE_SIZE
    })
    if (invalid) {
      const extension = invalid.name.split('.').pop()?.toLowerCase()
      setError(!['pdf', 'txt'].includes(extension) ? 'Only PDF and TXT files are supported.' : `${invalid.name} must be between 1 byte and 10 MB.`)
      return
    }
    setUploading(true)
    try {
      await api.uploadDocuments(activeChatId, files)
      const updatedDocuments = await api.getDocuments(activeChatId)
      setDocuments(updatedDocuments)
      setSelectedDocuments(new Set(updatedDocuments.filter(doc => doc.status === 'ready').map(doc => doc.id)))
      setSourceNotice(`${files.length} ${files.length === 1 ? 'document is' : 'documents are'} ready to use.`)
      window.setTimeout(() => setSourceNotice(''), 4000)
    } catch (requestError) {
      setError(requestError.message)
      try {
        const updatedDocuments = await api.getDocuments(activeChatId)
        setDocuments(updatedDocuments)
      } catch (refreshError) {
        setError(`${requestError.message} Could not refresh the document list: ${refreshError.message}`)
      }
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function sendQuestion(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || !activeChatId || sending) return
    if (!readyDocuments.length) {
      setError('Upload a PDF or text file before asking a question.')
      return
    }
    if (!selectedDocuments.size) {
      setError('Select at least one document to use as a source.')
      return
    }
    setError('')
    setQuestion('')
    setSending(true)
    const temporaryId = `pending-${Date.now()}`
    setMessages(current => [...current, { id: temporaryId, role: 'user', content: text, created_at: new Date().toISOString() }])
    try {
      const result = await api.ask(activeChatId, text, Array.from(selectedDocuments))
      setMessages(current => [
        ...current.filter(message => message.id !== temporaryId),
        result.user_message,
        { ...result.assistant_message, sources: result.sources || [] },
      ])
      setChats(current => current.map(chat => chat.id === activeChatId ? { ...chat, title: result.chat_title, updated_at: new Date().toISOString() } : chat))
      setChats(current => [...current].sort((first, second) => new Date(second.updated_at || 0) - new Date(first.updated_at || 0)))
    } catch (requestError) {
      setMessages(current => current.filter(message => message.id !== temporaryId))
      setQuestion(text)
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  function toggleDocument(documentId) {
    setSelectedDocuments(current => {
      const next = new Set(current)
      if (next.has(documentId)) {
        if (next.size === 1) {
          setError('Keep at least one document selected as a source.')
          return current
        }
        next.delete(documentId)
      } else {
        next.add(documentId)
      }
      setError('')
      return next
    })
  }

  async function handleLogout() {
    setLogoutBusy(true)
    setError('')
    try {
      await onLogout()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLogoutBusy(false)
      setProfileOpen(false)
    }
  }

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    uploadFiles(event.dataTransfer.files)
  }

  return (
    <main className="workspace">
      {sidebarOpen && <button type="button" className="mobile-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <Brand />
          <button type="button" className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><Icon name="close" /></button>
        </div>
        <button className="button button-primary new-chat-button" type="button" onClick={createChat}>
          <Icon name="plus" size={17} /> New conversation <span className="shortcut">⌘ K</span>
        </button>

        <div className="sidebar-section">
          <div className="section-heading"><span>YOUR LIBRARY</span><span className="section-count">{documents.length || ''}</span></div>
          <div className="sidebar-library">
            <button type="button" className="library-link" onClick={() => fileInputRef.current?.click()} disabled={!activeChatId || uploading}>
              <span className="library-icon"><Icon name="document" size={16} /></span>
              <span>{uploading ? 'Adding files…' : 'Add documents'}</span>
              {!activeChatId && <span className="library-hint">Start a chat</span>}
            </button>
            {documents.length > 0 && (
              <div className="sidebar-documents">
                {documents.slice(0, 4).map(document => (
                  <div className="sidebar-document" key={document.id}>
                    <span className={`mini-file ${document.filename?.toLowerCase().endsWith('.pdf') ? 'mini-pdf' : 'mini-txt'}`}>{document.filename?.toLowerCase().endsWith('.pdf') ? 'P' : 'T'}</span>
                    <span title={document.filename}>{document.filename}</span>
                  </div>
                ))}
                {documents.length > 4 && <span className="more-documents">+{documents.length - 4} more in this chat</span>}
              </div>
            )}
          </div>
        </div>

        <div className="sidebar-section chats-section">
          <div className="section-heading"><span>RECENT CONVERSATIONS</span><span className="section-count">{chats.length || ''}</span></div>
          <div className="chat-list">
            {loading && chats.length === 0 && <div className="sidebar-loading"><span className="spinner spinner-small" /> Loading conversations</div>}
            {!loading && !chats.length && <p className="sidebar-empty">Your conversations will appear here.</p>}
            {chats.map(chat => <ChatRow key={chat.id} chat={chat} active={chat.id === activeChatId} onClick={() => selectChat(chat.id)} />)}
            {chatsHaveMore && <button className="load-more-chats" type="button" onClick={loadMoreChats} disabled={loadingMoreChats}>{loadingMoreChats ? 'Loading…' : 'Load more conversations'}</button>}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-note"><span className="privacy-mark"><Icon name="book" size={15} /></span><span>Built around your documents.<br /><strong>Answers with context.</strong></span></div>
          <div className="profile-wrap">
            {profileOpen && (
              <div className="profile-menu">
                <div className="profile-menu-user"><Avatar user={user} small /><div><strong>{user.name}</strong><span>{user.email}</span></div></div>
                <button type="button" onClick={handleLogout} disabled={logoutBusy}><Icon name="logout" size={16} />{logoutBusy ? 'Signing out…' : 'Sign out'}</button>
              </div>
            )}
            <button type="button" className={`profile-button${profileOpen ? ' profile-active' : ''}`} onClick={() => setProfileOpen(open => !open)} aria-expanded={profileOpen}>
              <Avatar user={user} />
              <span className="profile-copy"><strong>{user.name}</strong><span>{user.email}</span></span>
              <Icon name="chevron" size={16} className="profile-chevron" />
            </button>
          </div>
        </div>
      </aside>

      <section className="main-panel" onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }} onDrop={handleDrop}>
        <header className="topbar">
          <button type="button" className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Icon name="menu" /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{activeChat?.title || 'New conversation'}</strong></div>
          <div className="topbar-right"><span className="secure-label"><span /> Private workspace</span><Avatar user={user} small /></div>
        </header>

        <div className="workspace-content">
          <section className="conversation-column">
            <div className="conversation-heading">
              <div>
                <span className="conversation-kicker">{activeChat ? 'YOUR READING SPACE' : 'A CLEARER WAY TO READ'}</span>
                <h1>{activeChat?.title || 'What would you like to understand?'}</h1>
                <p>{activeChat ? 'Ask a question and Folio will look through your selected documents.' : 'Start a conversation, then add the documents you want to explore.'}</p>
              </div>
              {activeChat && <span className="chat-date">{formatTime(activeChat.updated_at || activeChat.created_at)}</span>}
            </div>

            <ErrorBanner onDismiss={() => setError('')}>{error}</ErrorBanner>

            <div className={`conversation-body${dragging ? ' conversation-dragging' : ''}`}>
              {dragging && <div className="drop-overlay"><div><Icon name="upload" size={27} /><strong>Drop your documents here</strong><span>PDF and TXT, up to 10 MB each</span></div></div>}
              {!activeChat ? (
                <div className="welcome-state">
                  <div className="welcome-art">
                    <div className="welcome-paper paper-back"><span /><span /><span /></div>
                    <div className="welcome-paper paper-front"><div className="paper-symbol"><Icon name="sparkle" size={21} /></div><span /><span /><span className="paper-line-short" /></div>
                  </div>
                  <span className="welcome-eyebrow">A THOUGHTFUL PLACE FOR YOUR FILES</span>
                  <h2>Good questions start<br />with good reading.</h2>
                  <p>Create a conversation, add a PDF or text file, and ask about what’s inside. Your answers stay tied to your sources.</p>
                  <button type="button" className="button button-primary" onClick={createChat}><Icon name="plus" size={17} /> Start a conversation</button>
                </div>
              ) : loadingChat ? (
                <div className="loading-state"><span className="spinner" /><span>Opening your conversation…</span></div>
              ) : messages.length === 0 ? (
                <div className="empty-chat">
                  <div className="empty-chat-icon"><Icon name={documents.length ? 'sparkle' : 'document'} size={22} /></div>
                  <h2>{documents.length ? 'Your documents are ready.' : 'First, bring something to read.'}</h2>
                  <p>{documents.length ? 'Ask about a detail, a concept, or how ideas connect across your files.' : 'Add a PDF or plain text file to give this conversation its context.'}</p>
                  {!documents.length && <button type="button" className="button button-secondary" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Icon name="upload" size={16} />{uploading ? 'Adding files…' : 'Choose documents'}</button>}
                  {documents.length > 0 && <div className="suggestion-list"><button type="button" onClick={() => setQuestion('Give me a concise overview of these documents.')}>Give me a concise overview</button><button type="button" onClick={() => setQuestion('What are the most important ideas in these documents?')}>What are the key ideas?</button></div>}
                </div>
              ) : (
                <div className="message-list">
                  {messagesHaveMore && <button className="load-older" type="button" onClick={loadOlderMessages} disabled={loadingOlderMessages}>{loadingOlderMessages ? <><span className="spinner spinner-small" /> Loading earlier messages…</> : '↑  Load earlier messages'}</button>}
                  {messages.map(message => <MessageBubble key={message.id} message={message} />)}
                  {sending && <div className="message message-assistant"><div className="assistant-avatar"><Icon name="sparkle" size={16} /></div><div className="thinking-indicator"><span /><span /><span /></div></div>}
                  <div ref={messageEndRef} />
                </div>
              )}
            </div>

            <div className="composer-area">
              {sourceNotice && <div className="source-notice"><Icon name="check" size={15} />{sourceNotice}</div>}
              <form className="composer" onSubmit={sendQuestion}>
                <textarea value={question} onChange={event => setQuestion(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendQuestion(event) } }} placeholder={readyDocuments.length ? 'Ask something about your documents…' : 'Add a document to start asking questions…'} aria-label="Ask a question about your documents" rows={2} disabled={!activeChat || sending} />
                <div className="composer-footer">
                  <div className="composer-hint"><Icon name="book" size={14} /><span>{selectedDocuments.size || 0} of {readyDocuments.length} sources selected</span></div>
                  <div className="composer-actions">
                    <span className="enter-hint">↵ to send</span>
                    <button className="send-button" type="submit" aria-label="Send question" disabled={!activeChat || !question.trim() || sending || !readyDocuments.length}><Icon name="send" size={17} /></button>
                  </div>
                </div>
              </form>
              <p className="composer-disclaimer">Folio answers from your files. Check the source context for important details.</p>
            </div>
          </section>

          <aside className="documents-panel">
            <div className="documents-panel-heading">
              <div><span className="panel-kicker">THIS CONVERSATION</span><h2>Sources <span>{documents.length}</span></h2></div>
              <button className="icon-button add-document-button" type="button" onClick={() => fileInputRef.current?.click()} disabled={!activeChat || uploading} aria-label="Add a document"><Icon name="plus" size={18} /></button>
            </div>
            <p className="documents-intro">Choose which documents Folio should use to answer.</p>
            {!activeChat ? (
              <div className="sources-empty"><Icon name="document" size={19} /><span>Start a conversation to add sources.</span></div>
            ) : !documents.length ? (
              <button type="button" className="source-upload-card" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                <span className="source-upload-icon"><Icon name="upload" size={18} /></span>
                <strong>{uploading ? 'Adding your files…' : 'Add your first document'}</strong>
                <span>PDF or TXT · Up to 10 MB</span>
                {uploading && <span className="spinner spinner-small" />}
              </button>
            ) : (
              <>
                <div className="source-list">
                  {documents.map(document => <DocumentRow key={document.id} document={document} selected={selectedDocuments.has(document.id)} onToggle={() => toggleDocument(document.id)} />)}
                </div>
                <button className="add-source-link" type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}><Icon name="plus" size={15} />{uploading ? 'Adding files…' : 'Add another document'}</button>
                {readyDocuments.length > 0 && <div className="source-selection-note"><Icon name="check" size={14} /><span>{selectedDocuments.size} {selectedDocuments.size === 1 ? 'source' : 'sources'} included in answers</span></div>}
              </>
            )}
            <div className="supported-files">
              <div className="supported-heading"><Icon name="check" size={15} /><strong>Made for focused reading</strong></div>
              <p>Only the documents you add are used to answer your questions.</p>
              <div className="file-tags"><span>PDF</span><span>TXT</span><span>10 MB max</span></div>
            </div>
          </aside>
        </div>
      </section>

      <input ref={fileInputRef} className="visually-hidden" type="file" accept=".pdf,.txt,application/pdf,text/plain" multiple onChange={event => uploadFiles(event.target.files)} />
    </main>
  )
}

function App() {
  const [pathname, setPathname] = useState(window.location.pathname)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [authError, setAuthError] = useState('')

  const navigate = useCallback((path, options = {}) => {
    if (window.location.pathname !== path) window.history.pushState({}, '', path)
    setPathname(path)
    setNotice(options.notice || '')
    setAuthError('')
  }, [])

  useEffect(() => {
    const handlePopState = () => { setPathname(window.location.pathname); setNotice('') }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    let mounted = true
    api.me()
      .then(currentUser => { if (mounted) setUser(currentUser) })
      .catch(requestError => {
        if (mounted && !(requestError instanceof ApiError && requestError.status === 401)) {
          setAuthError(`Could not connect to your workspace: ${requestError.message}`)
        }
      })
      .finally(() => { if (mounted) setAuthLoading(false) })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (user && (pathname === '/login' || pathname === '/register')) window.history.replaceState({}, '', '/')
    else if (!user && pathname !== '/login' && pathname !== '/register') window.history.replaceState({}, '', '/login')
  }, [authLoading, user, pathname])

  async function logout() {
    await api.logout()
    setUser(null)
    navigate('/login')
  }

  function handleAuthenticated(authenticatedUser) {
    setUser(authenticatedUser)
    setNotice('')
    setAuthError('')
    window.history.replaceState({}, '', '/')
    setPathname('/')
  }

  if (authLoading) {
    return <main className="app-loading"><Brand /><span className="spinner" /><p>Opening your workspace…</p></main>
  }

  if (user) return <Dashboard user={user} onLogout={logout} />
  const mode = pathname === '/register' ? 'register' : 'login'
  return <AuthPage key={mode} mode={mode} onNavigate={navigate} onAuthenticated={handleAuthenticated} notice={notice} authError={authError} />
}

export default App
