import { cn } from "@/lib/utils"

export function CitationChip({ className, documentId, pageNumber, filename, onClick, ...props }) {
  const label = pageNumber ? `[p. ${pageNumber}]` : `[doc ${documentId}]`
  return (
    <button
      aria-label={filename ? `${filename}${pageNumber ? `, page ${pageNumber}` : ""}` : label}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-accent bg-accentBg text-accent text-[10px] font-medium px-2 py-1 hover:bg-accent transition-colors",
        className
      )}
      onClick={onClick}
      {...props}
    >
      <span className="font-mono">{label}</span>
    </button>
  )
}
