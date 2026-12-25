import { forwardRef } from "react"
import { FileText, Cpu } from "lucide-react"
import { cn } from "@/lib/utils"
import { CitationChip } from "@/components/ui/citation-chip"

export const MessageBubble = forwardRef(({ className, message, onCitationClick, ...props }, ref) => {
  const isUser = message.role === "user"
  const sources = message.sources || []

  return (
    <article ref={ref} className={cn("flex gap-3", isUser ? "justify-end self-end" : "justify-start self-start", className)} {...props}>
      {!isUser && (
        <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-md border border-border bg-panel text-inkSecondary text-[10px]">
          <Cpu size={12} />
        </div>
      )}
      <div className={cn("min-w-0 max-w-[72ch] rounded-md border border-border px-3 py-2.5 text-sm leading-relaxed overflow-wrap-anywhere shadow-sm", isUser ? "bg-accent text-white border-accent" : "bg-panel text-ink border-border")}>
        <div className={cn("text-right text-[10px] uppercase tracking-wider text-inkMuted mb-1.5", isUser ? "" : "font-medium")}>
          {isUser ? "You" : "Assistant"}
        </div>
        <div className="whitespace-pre-wrap break-words">{message.content}</div>
        {sources.length > 0 && !isUser && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {sources.map((source, i) => (
              <CitationChip
                key={`${source.filename}-${source.page_number}-${i}`}
                documentId={source.document_id}
                pageNumber={source.page_number}
                filename={source.filename}
                onClick={() => onCitationClick?.(source)}
              />
            ))}
          </div>
        )}
      </div>
      {isUser && (
        <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-md border border-border bg-panel text-inkSecondary text-[10px]">
          <FileText size={12} />
        </div>
      )}
    </article>
  )
})

MessageBubble.displayName = "MessageBubble"

export const TypingIndicator = ({ className }) => (
  <div className={cn("flex items-center gap-1 px-3 py-2.5 text-[10px] font-medium text-inkSecondary", className)}>
    <div className="flex h-2.5 w-2.5 flex-col gap-1">
      <div className="h-1 w-1 rounded-full bg-inkSecondary animate-ping" />
      <div className="h-1 w-1 rounded-full bg-inkSecondary animate-ping" style={{ animationDelay: "200ms" }} />
      <div className="h-1 w-1 rounded-full bg-inkSecondary animate-ping" style={{ animationDelay: "400ms" }} />
    </div>
    <span>Generating answer</span>
  </div>
)
