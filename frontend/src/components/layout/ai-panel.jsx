import { useRef, useState } from "react"
import {
  Check,
  ChevronLeft,
  ExternalLink,
  FileText,
  LoaderCircle,
  Plus,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react"

const QUICK_PROMPTS = [
  { label: "Summarize documents", prompt: "Summarize the key points from my selected documents." },
  { label: "Extract action items", prompt: "Extract the action items from my selected documents." },
  { label: "Check citations", prompt: "Check the important claims in my selected documents and cite the supporting pages." },
]

function StatusBadge({ status }) {
  const normalized = (status || "unknown").toLowerCase()
  return <span className={`status-badge status-${normalized}`}>{status || "unknown"}</span>
}

export function AiPanel({
  activeChat,
  documents,
  selectedDocumentIds,
  sources,
  chunks,
  chunksFor,
  chunksLoading,
  sending,
  uploading,
  onClose,
  onToggleDocument,
  onUpload,
  onAsk,
  onOpenChunks,
}) {
  const [tab, setTab] = useState("Sources")
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const acceptFiles = (fileList) => {
    if (fileList?.length) onUpload(Array.from(fileList))
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <aside className="ai-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Workspace</span>
          <h2>AI context</h2>
        </div>
        <button className="icon-button panel-close" type="button" onClick={onClose} aria-label="Close AI panel">
          <X size={18} />
        </button>
      </div>

      <div className="panel-tabs" role="tablist" aria-label="AI context sections">
        {["Sources", "Docs", "AI Actions"].map((name) => (
          <button
            key={name}
            className={`panel-tab${tab === name ? " active" : ""}`}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
          >
            {name}
            {name === "Docs" && documents.length > 0 && <span className="tab-count">{documents.length}</span>}
          </button>
        ))}
      </div>

      <div className="panel-content">
        {tab === "Sources" && (
          <section className="panel-section">
            <div className="section-heading">
              <div>
                <h3>Answer sources</h3>
                <p>References from the latest reply</p>
              </div>
              <span className="quiet-count">{sources.length}</span>
            </div>
            {!activeChat ? (
              <div className="panel-empty">Start a chat to see grounded sources here.</div>
            ) : sources.length === 0 ? (
              <div className="panel-empty">
                <Sparkles size={18} />
                <span>Ask a question to see cited pages and excerpts.</span>
              </div>
            ) : (
              <div className="source-list">
                {sources.map((source, index) => (
                  <button
                    className="source-card"
                    key={`${source.document_id}-${source.page_number}-${index}`}
                    type="button"
                    onClick={() => onOpenChunks(source.document_id)}
                  >
                    <span className="source-meta">
                      <FileText size={14} />
                      <span className="source-filename">{source.filename}</span>
                      {source.page_number != null && <span className="page-tag">p. {source.page_number}</span>}
                    </span>
                    <span className="source-snippet">{source.snippet || source.chunk_text || "Open document chunks"}</span>
                  </button>
                ))}
              </div>
            )}
            {chunksFor != null && (
              <div className="chunk-viewer">
                <div className="chunk-heading">
                  <div>
                    <span className="eyebrow">Document chunks</span>
                    <h3>{documents.find((doc) => doc.id === chunksFor)?.filename || "Selected document"}</h3>
                  </div>
                  <button className="icon-button small-icon-button" type="button" onClick={() => onOpenChunks(null)} aria-label="Close chunk viewer">
                    <X size={15} />
                  </button>
                </div>
                {chunksLoading ? (
                  <div className="inline-loading"><LoaderCircle size={15} className="spin" /> Loading chunks…</div>
                ) : chunks.length === 0 ? (
                  <p className="empty-hint">No text chunks are available for this document.</p>
                ) : (
                  <div className="chunk-list">
                    {chunks.map((chunk) => (
                      <article className="chunk-card" key={chunk.id}>
                        <span className="page-tag">p. {chunk.page_number ?? "—"}</span>
                        <p>{chunk.chunk_text}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {tab === "Docs" && (
          <section className="panel-section">
            <div className="section-heading">
              <div>
                <h3>Documents</h3>
                <p>{selectedDocumentIds.length ? `${selectedDocumentIds.length} selected` : "All documents in scope"}</p>
              </div>
              <span className="quiet-count">{documents.length}</span>
            </div>
            <p className="scope-note">
              <Check size={14} />
              {selectedDocumentIds.length ? "Only selected files will be searched." : "No selection means all files are searched."}
            </p>
            <div className="document-list">
              {documents.length === 0 ? (
                <div className="panel-empty">No documents yet. Upload a PDF or TXT to get started.</div>
              ) : documents.map((document) => {
                const selected = selectedDocumentIds.includes(document.id)
                const ready = document.status === "ready"
                return (
                  <div className="document-card" key={document.id}>
                    <label className={`document-select${ready ? "" : " is-disabled"}`}>
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!ready}
                        onChange={() => onToggleDocument(document.id)}
                        aria-label={`Include ${document.filename}`}
                      />
                      <span className="fake-checkbox"><Check size={12} /></span>
                    </label>
                    <FileText size={17} className="document-icon" />
                    <span className="document-name" title={document.filename}>{document.filename}</span>
                    <StatusBadge status={document.status} />
                    {document.url && ready && (
                      <a
                        className="icon-button external-link"
                        href={document.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${document.filename}`}
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
            <div
              className={`upload-dropzone${dragging ? " is-dragging" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                acceptFiles(event.dataTransfer.files)
              }}
            >
              <input
                ref={inputRef}
                className="visually-hidden"
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                multiple
                onChange={(event) => acceptFiles(event.target.files)}
              />
              <UploadCloud size={20} />
              <strong>Drop files to upload</strong>
              <span>PDF or TXT · up to 10 MB per file</span>
              <button className="secondary-button" type="button" disabled={!activeChat || uploading} onClick={() => inputRef.current?.click()}>
                {uploading ? <LoaderCircle size={15} className="spin" /> : <Plus size={15} />}
                {uploading ? "Uploading…" : "Choose files"}
              </button>
            </div>
          </section>
        )}

        {tab === "AI Actions" && (
          <section className="panel-section">
            <div className="section-heading">
              <div>
                <h3>Grounded prompts</h3>
                <p>Answers are based on your document scope</p>
              </div>
              <Sparkles size={17} className="action-sparkle" />
            </div>
            <div className="action-list">
              {QUICK_PROMPTS.map((item) => (
                <button
                  className="action-card"
                  type="button"
                  key={item.label}
                  disabled={!activeChat || !documents.some((document) => document.status === "ready") || sending}
                  onClick={() => onAsk(item.prompt)}
                >
                  <span className="action-icon"><Sparkles size={15} /></span>
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.prompt}</small>
                  </span>
                  <ChevronLeft size={15} className="action-arrow" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  )
}
