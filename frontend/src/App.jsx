import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import ReactMarkdown from 'react-markdown'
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
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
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
        <Icon name="sparkle" size={19} strokeWidth={2} />
      </span>
      {!compact && <span className="brand-name">folio<span>.</span></span>}
    </a>
  )
}

function Avatar({ user }) {
  const initials = (user?.name || user?.email || 'U').trim().slice(0, 1).toUpperCase()
  return <span className="avatar" aria-hidden="true">{initials}</span>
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
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) {
        await api.register(form)
        onNavigate('/login', { notice: 'Your account is ready. Sign in with your username.' })
      } else {
        const result = await api.login({ username: form.username, password: form.password })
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
        <div className="auth-story-top">
          <Brand />
          <span className="auth-edition">A BETTER WAY TO READ</span>
        </div>
        <div className="auth-story-content">
          <span className="eyebrow"><span className="eyebrow-dot" /> YOUR PERSONAL RESEARCH SPACE</span>
          <h1>Read between<br />the <em>pages.</em></h1>
          <p>Turn the documents you already have into a library you can actually think with. Ask a question, follow the evidence, and keep moving.</p>
          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-toolbar"><span /><span /><span /><i>FIELD NOTES&nbsp; / &nbsp;01</i></div>
            <div className="auth-preview-page">
              <span className="auth-preview-label">DOCUMENT SUMMARY</span>
              <strong>Good ideas deserve<br />better questions.</strong>
              <span className="auth-preview-line" /><span className="auth-preview-line" /><span className="auth-preview-line short" />
              <div className="auth-preview-highlight"><span /> Three useful passages, ready to explore.</div>
            </div>
            <span className="auth-preview-stamp">F / 01</span>
          </div>
          <div className="auth-note">
            <div className="auth-note-icon"><Icon name="document" size={19} /></div>
            <div><strong>Your sources stay in view</strong><span>Every answer connects back to your files.</span></div>
            <Icon name="arrow" size={16} className="auth-note-arrow" />
          </div>
        </div>
        <div className="auth-story-footer"><span>Make room for a better kind of reading.</span><span>© 2026 Folio</span></div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="auth-kicker">{isRegister ? 'GET YOUR SPACE STARTED' : 'YOUR LIBRARY IS WAITING'}</span>
            <h2>{isRegister ? 'Make it yours.' : 'Pick up a good question.'}</h2>
            <p>{isRegister ? 'Create an account to start making more of what you read.' : 'Sign in and get back to the ideas that matter.'}</p>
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
            {isRegister ? (
              <>
                <label className="field">
                  <span>Username</span>
                  <input autoComplete="username" name="username" placeholder="e.g. alex_morgan" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" required />
                  <small className="field-hint">3–30 characters; letters, numbers, and underscores.</small>
                </label>
                <label className="field">
                  <span>Email address</span>
                  <input autoComplete="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required />
                </label>
              </>
            ) : (
              <label className="field">
                <span>Username</span>
                <input autoComplete="username" name="username" placeholder="Your username" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} required />
                <small className="field-hint">Existing accounts can also sign in with email.</small>
              </label>
            )}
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

function ChatRow({ chat, active, menuOpen, menuPosition, menuRef, menuTriggerRef, onClick, onMenuToggle, onRename, onDelete }) {
  return (
    <div className={`chat-row-wrap${active ? ' is-active' : ''}`}>
      <button className="chat-row" type="button" onClick={onClick} title={chat.title}>
        <Icon name="message" size={16} />
        <span>{chat.title || 'New conversation'}</span>
      </button>
      <button ref={menuTriggerRef} className="icon-button chat-menu-toggle" type="button" onClick={onMenuToggle} aria-label={`Options for ${chat.title || 'conversation'}`} aria-expanded={menuOpen}>
        <Icon name="more" size={17} />
      </button>
      {menuOpen && createPortal(
        <div ref={menuRef} className="chat-actions-menu" style={menuPosition}>
          <button type="button" onClick={onRename}>Rename</button>
          <button type="button" onClick={onDelete}>Delete</button>
        </div>,
        document.body,
      )}
    </div>
  )
}

function DocumentRow({ document, index }) {
  const extension = document.filename?.split('.').pop()?.toLowerCase()
  const canOpen = document.status === 'ready' && document.url
  const content = <>
      <span className="document-number">{index + 1}</span>
      <span className={`file-type ${extension === 'pdf' ? 'file-pdf' : 'file-text'}`}>{extension === 'pdf' ? 'PDF' : 'TXT'}</span>
      <span className="document-name" title={document.filename}>{document.filename}</span>
      {document.status !== 'ready' && <span className="document-status">{document.status}</span>}
      {canOpen && <Icon name="arrow" size={14} className="document-open-icon" />}
    </>
  return canOpen
    ? <a className="document-row document-row-open" href={document.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${document.filename} in a new tab`}>{content}</a>
    : <div className="document-row" aria-disabled="true">{content}</div>
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  const citedSources = []
  const answerContent = (isUser ? '' : message.content || '').replace(
    /^[ \t]*\[(.+),[ \t]*Page[ \t\u00a0\u202f]+(\d+)\][ \t]*\r?$/gim,
    (_citation, filename, page) => {
      citedSources.push({ filename: filename.trim(), page_number: Number(page) })
      return ''
    },
  ).replace(/\n{3,}/g, '\n\n')
  const sources = isUser ? [] : [...new Map([...citedSources, ...(message.sources || [])]
    .filter(source => source.filename)
    .map(source => {
      const filename = source.filename.trim()
      const normalized = { ...source, filename }
      return [`${filename.toLowerCase()}:${source.page_number ?? ''}`, normalized]
    })).values()]
  return (
    <article className={`message message-${isUser ? 'user' : 'assistant'}`}>
      {!isUser && <div className="assistant-avatar"><Icon name="sparkle" size={16} /></div>}
      <div className="message-body">
        {!isUser && <span className="message-label">Folio</span>}
        {message.streaming && !message.content
          ? <div className="thinking-indicator"><span /><span /><span /></div>
          : <div className={`message-content${isUser ? ' message-plain' : ' message-markdown'}`}>
              {isUser ? message.content : <ReactMarkdown>{answerContent}</ReactMarkdown>}
            </div>}
        {sources.length > 0 && (
          <div className="message-sources" aria-label="Answer sources">
            <span className="message-source-label">Sources</span>
            <div>{sources.map(source => (
              <span className="source-citation" key={`${source.document_id ?? source.filename}-${source.page_number ?? ''}`}>
                <Icon name="document" size={13} />
                <span className="source-filename">{source.filename}</span>
                {source.page_number && <span className="source-page">Page {source.page_number}</span>}
              </span>
            ))}</div>
          </div>
        )}
      </div>
    </article>
  )
}

function Dashboard({ user, onLogout }) {
  const [chats, setChats] = useState([])
  const [chatsHaveMore, setChatsHaveMore] = useState(false)
  const [activeChatId, setActiveChatId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messagesHaveMore, setMessagesHaveMore] = useState(false)
  const [documents, setDocuments] = useState([])
  const [question, setQuestion] = useState('')
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(() => localStorage.getItem('folio-theme') === 'dark' ? 'dark' : 'light')
  const [loading, setLoading] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [loadingMoreChats, setLoadingMoreChats] = useState(false)
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [openChatMenuId, setOpenChatMenuId] = useState(null)
  const [chatMenuPosition, setChatMenuPosition] = useState({ top: 0, left: 0 })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [sourceNotice, setSourceNotice] = useState('')
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 720px)').matches)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [documentsCollapsed, setDocumentsCollapsed] = useState(false)
  const [documentsOpen, setDocumentsOpen] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const savedWidth = Number(localStorage.getItem('folio-sidebar-width'))
    return savedWidth >= 220 && savedWidth <= 380 ? savedWidth : window.innerWidth <= 1120 ? 244 : 276
  })
  const [documentsWidth, setDocumentsWidth] = useState(() => {
    const savedWidth = Number(localStorage.getItem('folio-documents-width'))
    return savedWidth >= 220 && savedWidth <= 380 ? savedWidth : window.innerWidth <= 900 ? 226 : window.innerWidth <= 1120 ? 240 : 268
  })
  const fileInputRef = useRef(null)
  const messageEndRef = useRef(null)
  const chatMenuRef = useRef(null)
  const chatMenuTriggerRef = useRef(null)
  const resizingPanelRef = useRef(null)
  const chatRequestId = useRef(0)

  const activeChat = useMemo(() => chats.find(chat => chat.id === activeChatId) || null, [chats, activeChatId])
  const readyDocuments = useMemo(() => documents.filter(document => document.status === 'ready'), [documents])

  useEffect(() => {
    localStorage.setItem('folio-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('folio-sidebar-width', String(sidebarWidth))
  }, [sidebarWidth])

  useEffect(() => {
    localStorage.setItem('folio-documents-width', String(documentsWidth))
  }, [documentsWidth])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 720px)')
    const updateViewportMode = event => {
      setIsMobile(event.matches)
      if (!event.matches) {
        setSidebarOpen(false)
        setDocumentsOpen(false)
      }
    }
    mediaQuery.addEventListener('change', updateViewportMode)
    return () => mediaQuery.removeEventListener('change', updateViewportMode)
  }, [])

  useEffect(() => {
    function resizePanel(event) {
      const maxWidth = Math.min(380, Math.max(220, window.innerWidth * .32))
      if (resizingPanelRef.current === 'sidebar') {
        setSidebarWidth(Math.min(maxWidth, Math.max(220, event.clientX)))
      } else if (resizingPanelRef.current === 'documents') {
        setDocumentsWidth(Math.min(maxWidth, Math.max(220, window.innerWidth - event.clientX)))
      }
    }

    function stopResizing() {
      resizingPanelRef.current = null
      document.body.classList.remove('resizing-panels')
    }

    function clampPanelWidths() {
      const maxWidth = Math.min(380, Math.max(220, window.innerWidth * .32))
      setSidebarWidth(width => Math.min(width, maxWidth))
      setDocumentsWidth(width => Math.min(width, maxWidth))
    }

    clampPanelWidths()
    window.addEventListener('pointermove', resizePanel)
    window.addEventListener('pointerup', stopResizing)
    window.addEventListener('pointercancel', stopResizing)
    window.addEventListener('resize', clampPanelWidths)
    return () => {
      window.removeEventListener('pointermove', resizePanel)
      window.removeEventListener('pointerup', stopResizing)
      window.removeEventListener('pointercancel', stopResizing)
      window.removeEventListener('resize', clampPanelWidths)
      stopResizing()
    }
  }, [])

  useEffect(() => {
    if (openChatMenuId === null) return undefined

    function dismissMenu(event) {
      if (chatMenuRef.current?.contains(event.target) || chatMenuTriggerRef.current?.contains(event.target)) return
      setOpenChatMenuId(null)
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpenChatMenuId(null)
    }

    document.addEventListener('pointerdown', dismissMenu)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', dismissMenu)
    window.addEventListener('scroll', dismissMenu, true)
    return () => {
      document.removeEventListener('pointerdown', dismissMenu)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', dismissMenu)
      window.removeEventListener('scroll', dismissMenu, true)
    }
  }, [openChatMenuId])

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
    setOpenChatMenuId(null)
    setSidebarOpen(false)
    setDocumentsOpen(false)
    if (chatId !== activeChatId) {
      setMessages([])
      setDocuments([])
      setLoadingChat(true)
      setError('')
      setActiveChatId(chatId)
    }
  }

  function toggleSidebar() {
    if (isMobile) setSidebarOpen(true)
    else setSidebarCollapsed(current => !current)
  }

  function toggleDocumentsPanel() {
    if (isMobile) setDocumentsOpen(true)
    else setDocumentsCollapsed(current => !current)
  }

  function openDocumentsPanel() {
    if (isMobile) setDocumentsOpen(true)
    else setDocumentsCollapsed(false)
  }

  function startPanelResize(panel, event) {
    if (event.button !== 0) return
    event.preventDefault()
    resizingPanelRef.current = panel
    document.body.classList.add('resizing-panels')
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function resizePanelWithKeyboard(panel, event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const multiplier = panel === 'sidebar' ? direction : -direction
    const maxWidth = Math.min(380, Math.max(220, window.innerWidth * .32))
    const updateWidth = width => Math.min(maxWidth, Math.max(220, width + multiplier * 12))
    if (panel === 'sidebar') setSidebarWidth(updateWidth)
    else setDocumentsWidth(updateWidth)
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
      setMessages(current => {
        const existingIds = new Set(current.map(message => message.id))
        const olderMessages = result.messages.filter(message => {
          if (existingIds.has(message.id)) return false
          existingIds.add(message.id)
          return true
        })
        return [...olderMessages, ...current]
      })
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
    const documentMatch = text.match(/\b(?:document|doc)\s*#?\s*(\d+)\b/i)
    const requestedDocument = documentMatch ? documents[Number(documentMatch[1]) - 1] : null
    if (documentMatch && !requestedDocument) {
      setError(`There is no document ${documentMatch[1]} in this conversation.`)
      return
    }
    if (requestedDocument && requestedDocument.status !== 'ready') {
      setError(`Document ${documentMatch[1]} is not ready yet. Try again once it has finished processing.`)
      return
    }
    setError('')
    setQuestion('')
    setSending(true)
    const temporaryId = `pending-${Date.now()}`
    const assistantTemporaryId = `${temporaryId}-assistant`
    setMessages(current => [
      ...current,
      { id: temporaryId, role: 'user', content: text, created_at: new Date().toISOString() },
      { id: assistantTemporaryId, role: 'assistant', content: '', sources: [], streaming: true },
    ])
    try {
      const result = await api.ask(activeChatId, text, requestedDocument ? [requestedDocument.id] : null, (_token, answer) => {
        setMessages(current => current.map(message => message.id === assistantTemporaryId ? { ...message, content: answer, streaming: true } : message))
      })
      setMessages(current => [
        ...current.filter(message => message.id !== temporaryId && message.id !== assistantTemporaryId),
        { id: result.user_message_id, role: 'user', content: text, created_at: new Date().toISOString() },
        { id: result.assistant_message_id, role: 'assistant', content: result.answer, sources: result.sources || [], created_at: new Date().toISOString() },
      ])
      setChats(current => current.map(chat => chat.id === activeChatId ? { ...chat, title: result.chat_title, updated_at: new Date().toISOString() } : chat))
      setChats(current => [...current].sort((first, second) => new Date(second.updated_at || 0) - new Date(first.updated_at || 0)))
    } catch (requestError) {
      setMessages(current => current.filter(message => message.id !== temporaryId && message.id !== assistantTemporaryId))
      setQuestion(text)
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  async function renameChat(chat) {
    setOpenChatMenuId(null)
    const title = window.prompt('Rename conversation', chat.title || '')
    if (title === null || !title.trim()) return
    try {
      const updatedChat = await api.updateChat(chat.id, title.trim())
      setChats(current => current.map(item => item.id === chat.id ? updatedChat : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteChat(chat) {
    setOpenChatMenuId(null)
    if (!window.confirm(`Delete "${chat.title || 'this conversation'}" and its documents? This cannot be undone.`)) return
    try {
      await api.deleteChat(chat.id)
      const remainingChats = chats.filter(item => item.id !== chat.id)
      setChats(remainingChats)
      if (chat.id === activeChatId) {
        setMessages([])
        setDocuments([])
        setActiveChatId(remainingChats[0]?.id ?? null)
        setLoadingChat(Boolean(remainingChats[0]))
      }
    } catch (requestError) {
      setError(requestError.message)
    }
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
    <main className="workspace" data-theme={theme} style={{ '--sidebar-width': `${sidebarWidth}px`, '--documents-width': `${documentsWidth}px` }}>
      {(sidebarOpen || documentsOpen) && <button type="button" className="mobile-scrim" aria-label="Close panels" onClick={() => { setSidebarOpen(false); setDocumentsOpen(false) }} />}
      <aside className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}${sidebarCollapsed && !isMobile ? ' sidebar-collapsed' : ''}`}>
        <div className="sidebar-header">
          <Brand />
          <button type="button" className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><Icon name="close" /></button>
        </div>
        <div className="sidebar-intro">
          <span>YOUR WORKSPACE</span>
          <strong>A library of your own.</strong>
          <p>Bring your reading together and follow the ideas worth keeping.</p>
        </div>
        <button className="button button-primary new-chat-button" type="button" onClick={createChat}>
          <Icon name="plus" size={17} /> New conversation <span className="shortcut">⌘ K</span>
        </button>

        <div className="sidebar-section">
          <div className="section-heading"><span>SOURCES</span><span className="section-count">{documents.length || ''}</span></div>
          <div className="sidebar-library">
            <button type="button" className="library-link" onClick={openDocumentsPanel}>
              <span className="library-icon"><Icon name="book" size={16} /></span>
              <span>View sources</span>
              {!activeChatId && <span className="library-hint">Start a chat</span>}
            </button>
          </div>
        </div>

        <div className="sidebar-section chats-section">
          <div className="section-heading"><span>RECENT CONVERSATIONS</span><span className="section-count">{chats.length || ''}</span></div>
          <div className="chat-list">
            {loading && chats.length === 0 && <div className="sidebar-loading"><span className="spinner spinner-small" /> Loading conversations</div>}
            {!loading && !chats.length && <p className="sidebar-empty">Your conversations will appear here.</p>}
            {chats.map(chat => <ChatRow
              key={chat.id}
              chat={chat}
              active={chat.id === activeChatId}
              menuOpen={openChatMenuId === chat.id}
              menuPosition={chatMenuPosition}
              menuRef={chatMenuRef}
              menuTriggerRef={openChatMenuId === chat.id ? chatMenuTriggerRef : null}
              onClick={() => selectChat(chat.id)}
              onMenuToggle={event => {
                if (openChatMenuId === chat.id) {
                  setOpenChatMenuId(null)
                  return
                }
                const bounds = event.currentTarget.getBoundingClientRect()
                const menuHeight = 84
                const top = window.innerHeight - bounds.bottom < menuHeight + 12
                  ? Math.max(8, bounds.top - menuHeight - 6)
                  : bounds.bottom + 6
                const left = Math.min(window.innerWidth - 156, Math.max(8, bounds.right - 144))
                setChatMenuPosition({ top, left })
                setOpenChatMenuId(chat.id)
              }}
              onRename={() => renameChat(chat)}
              onDelete={() => deleteChat(chat)}
            />)}
            {chatsHaveMore && <button className="load-more-chats" type="button" onClick={loadMoreChats} disabled={loadingMoreChats}>{loadingMoreChats ? 'Loading…' : 'Load more conversations'}</button>}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="profile-wrap">
            {profileOpen && (
              <div className="profile-menu">
                <div className="profile-menu-user"><div><strong>{user.name}</strong><span>{user.email}</span></div></div>
                <button type="button" onClick={handleLogout} disabled={logoutBusy}><Icon name="logout" size={16} />{logoutBusy ? 'Signing out…' : 'Sign out'}</button>
              </div>
            )}
            <button type="button" className={`profile-button${profileOpen ? ' profile-active' : ''}`} onClick={() => setProfileOpen(open => !open)} aria-expanded={profileOpen}>
              <Avatar user={user} />
              <span className="profile-copy"><strong>{user.name}</strong><span>{user.username ? `@${user.username}` : user.email}</span></span>
              <Icon name="chevron" size={16} className="profile-chevron" />
            </button>
          </div>
        </div>
      </aside>

      {!isMobile && !sidebarCollapsed && <div
        className="panel-resizer sidebar-resizer"
        role="separator"
        aria-label="Resize navigation panel"
        aria-orientation="vertical"
        aria-valuemin={220}
        aria-valuemax={Math.min(380, Math.max(220, window.innerWidth * .32))}
        aria-valuenow={Math.round(sidebarWidth)}
        tabIndex={0}
        onPointerDown={event => startPanelResize('sidebar', event)}
        onKeyDown={event => resizePanelWithKeyboard('sidebar', event)}
      />}

      <section className="main-panel" onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }} onDrop={handleDrop}>
        <header className="topbar">
          <div className="topbar-leading">
            <button type="button" className="icon-button sidebar-toggle-button" aria-label={isMobile ? 'Open navigation' : sidebarCollapsed ? 'Show navigation panel' : 'Hide navigation panel'} aria-expanded={isMobile ? sidebarOpen : !sidebarCollapsed} title={isMobile ? 'Open navigation' : sidebarCollapsed ? 'Show navigation panel' : 'Hide navigation panel'} onClick={toggleSidebar}><Icon name="menu" /></button>
            <span className="topbar-divider" aria-hidden="true" />
            <div className="topbar-heading">
              <span className="topbar-heading-mark"><Icon name="sparkle" size={16} /></span>
              <div><span className="topbar-eyebrow">FOLIO · DOCUMENT INTELLIGENCE</span><strong>Ask your library</strong></div>
            </div>
          </div>
          <div className="topbar-right">
            <span className={`assistant-status${sending ? ' is-busy' : ''}`} role="status" aria-live="polite">
              <span />
              {sending
                ? 'Writing answer'
                : readyDocuments.length
                  ? `${readyDocuments.length} source${readyDocuments.length === 1 ? '' : 's'} ready`
                  : activeChat ? 'Add documents to begin' : 'Ready when you are'}
            </span>
            <button type="button" className="icon-button panel-toggle-button" aria-label={isMobile ? 'Open sources' : documentsCollapsed ? 'Show sources panel' : 'Hide sources panel'} aria-expanded={isMobile ? documentsOpen : !documentsCollapsed} title={isMobile ? 'Open sources' : documentsCollapsed ? 'Show sources panel' : 'Hide sources panel'} onClick={toggleDocumentsPanel}><Icon name="book" size={17} /></button>
            <button type="button" className="icon-button theme-toggle" onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
            </button>
          </div>
        </header>

        <div className="workspace-content">
          <section className="conversation-column">
            <div className="conversation-heading">
              <div>
                <span className="conversation-breadcrumb">YOUR LIBRARY <span>/</span> CONVERSATION</span>
                <h1>{activeChat?.title || 'Start with a question.'}</h1>
              </div>
              <span className="conversation-mark"><Icon name="sparkle" size={18} /> GROUNDED IN YOUR FILES</span>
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
                  {!documents.length && <button type="button" className="button button-secondary sources-action" onClick={openDocumentsPanel}>Open sources to add a document</button>}
                  {documents.length > 0 && <div className="suggestion-list"><button type="button" onClick={() => setQuestion('Give me a concise overview of these documents.')}>Give me a concise overview</button><button type="button" onClick={() => setQuestion('What are the most important ideas in these documents?')}>What are the key ideas?</button></div>}
                </div>
              ) : (
                <div className="message-list">
                  {messagesHaveMore && <button className="load-older" type="button" onClick={loadOlderMessages} disabled={loadingOlderMessages}>{loadingOlderMessages ? <><span className="spinner spinner-small" /> Loading earlier messages…</> : '↑  Load earlier messages'}</button>}
                  {messages.map(message => <MessageBubble key={message.id} message={message} />)}
                  <div ref={messageEndRef} />
                </div>
              )}
            </div>

            <div className="composer-area">
              {sourceNotice && <div className="source-notice"><Icon name="check" size={15} />{sourceNotice}</div>}
              <form className="composer" onSubmit={sendQuestion}>
                <textarea value={question} onChange={event => setQuestion(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendQuestion(event) } }} placeholder={readyDocuments.length ? 'Ask something about your documents…' : 'Add a document to start asking questions…'} aria-label="Ask a question about your documents" rows={2} disabled={!activeChat || sending} />
                <div className="composer-footer">
                  <div className="composer-hint"><Icon name="book" size={14} /><span>{readyDocuments.length ? `Answers use all ${readyDocuments.length} ready source${readyDocuments.length === 1 ? '' : 's'}` : 'Add a document to begin'}</span></div>
                  <div className="composer-actions">
                    <span className="enter-hint">↵ to send</span>
                    <button className="send-button" type="submit" aria-label="Send question" disabled={!activeChat || !question.trim() || sending || !readyDocuments.length}><Icon name="send" size={17} /></button>
                  </div>
                </div>
              </form>
              <p className="composer-disclaimer">Folio answers from your files. Check the source context for important details.</p>
            </div>
          </section>

          {!isMobile && !documentsCollapsed && <div
            className="panel-resizer documents-resizer"
            role="separator"
            aria-label="Resize sources panel"
            aria-orientation="vertical"
            aria-valuemin={220}
            aria-valuemax={Math.min(380, Math.max(220, window.innerWidth * .32))}
            aria-valuenow={Math.round(documentsWidth)}
            tabIndex={0}
            onPointerDown={event => startPanelResize('documents', event)}
            onKeyDown={event => resizePanelWithKeyboard('documents', event)}
          />}
          <aside className={`documents-panel${documentsCollapsed && !isMobile ? ' documents-collapsed' : ''}${documentsOpen && isMobile ? ' documents-open' : ''}`}>
            <div className="documents-panel-heading">
              <div><span className="panel-kicker">THIS CONVERSATION</span><h2>Sources <span>{documents.length}</span></h2></div>
              <button type="button" className="icon-button add-document-button" aria-label="Add documents" title="Add documents" onClick={() => fileInputRef.current?.click()} disabled={!activeChatId || uploading}><Icon name="plus" size={17} /></button>
              <button type="button" className="icon-button mobile-panel-close" aria-label="Close sources" onClick={() => setDocumentsOpen(false)}><Icon name="close" /></button>
            </div>
            <p className="documents-intro">Add PDF or TXT files up to 10 MB each. Ready sources ground your answers.</p>
            {!activeChat ? (
              <div className="sources-empty"><Icon name="document" size={19} /><span>Start a conversation to add sources.</span></div>
            ) : !documents.length ? (
              <div className="sources-empty"><Icon name="document" size={19} /><span>Your uploaded files will appear here. Add one to start asking questions.</span></div>
            ) : (
              <div className="source-list">
                {documents.map((document, index) => <DocumentRow key={document.id} document={document} index={index} />)}
              </div>
            )}
            <div className="source-guidance">
              <span className="source-guidance-icon"><Icon name="sparkle" size={16} /></span>
              <div><strong>Need one specific file?</strong><span>Mention “document 2” in your question to focus on it.</span></div>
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
