import { forwardRef } from "react"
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
