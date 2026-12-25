import { forwardRef } from "react"
import { File, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export const DocumentRow = forwardRef(({ className, document, ...props }, ref) => {
  const extension = document.filename?.split(".").pop()?.toLowerCase()
  const isPdf = extension === "pdf"
  const canOpen = document.status === "ready" && document.url

  return (
    <a
      ref={ref}
      href={canOpen ? document.url : undefined}
      target={canOpen ? "_blank" : undefined}
      rel="noopener noreferrer"
      className={cn(
        "flex items-center gap-2.5 px-2.5 py-2 rounded-md border border-border bg-panel hover:border-accent transition-colors group cursor-pointer",
        canOpen ? "" : "opacity-70 cursor-not-allowed",
        className
      )}
      {...props}
    >
      <div className="flex-shrink-0 w-4 h-4 rounded-sm flex items-center justify-center text-[9px] font-bold border">
        {isPdf ? (
          <span className="text-[#1D4ED8] bg-[#EFF6FF]">PDF</span>
        ) : (
          <span className="text-[#4B5563] bg-[#F3F4F6]">TXT</span>
        )}
      </div>
      <span className="truncate min-w-0 text-sm text-ink">{document.filename}</span>
      <Badge variant={document.status === "ready" ? "success" : "neutral"} className="text-[10px] px-2 py-1">
        {document.status}
      </Badge>
    </a>
  )
})

DocumentRow.displayName = "DocumentRow"

export const PdfList = ({ className, documents, activeChat, fileInputRef, ...props }) => {
  return (
    <div className={cn("flex flex-col h-full", className)} {...props}>
      <div className="border-b border-border pb-3">
        <h2 className="text-xs font-semibold text-inkSecondary uppercase tracking-wider">PDF Context</h2>
      </div>
      <div className="flex-1 overflow-y-auto space-y-1.5 p-3">
        {!activeChat ? (
          <div className="flex items-center gap-2.5 px-3 py-4 rounded-md border border-dashed border-border bg-[#F9FAFB]">
            <File size={16} className="text-inkMuted" />
            <span className="text-xs text-inkSecondary">Start a conversation to add PDFs</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="flex items-center gap-2.5 px-3 py-4 rounded-md border border-dashed border-border bg-[#F9FAFB]">
            <File size={16} className="text-inkMuted" />
            <span className="text-xs text-inkSecondary">No PDFs attached yet</span>
          </div>
        ) : (
          <div className="space-y-1">
            {documents.map((doc, i) => (
              <DocumentRow key={doc.id} document={doc} index={i} />
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-border p-3">
        <button
          type="button"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-dashed border-border bg-panel text-inkSecondary text-sm font-medium hover:border-accent hover:text-accent transition-colors group"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={14} className="group-hover:text-accent transition-colors" />
          <span>Upload PDF</span>
        </button>
      </div>
    </div>
  )
}

PdfList.displayName = "PdfList"
