import { forwardRef } from "react"
import { MoreHorizontal, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export const ChatRow = forwardRef(
  ({ className, chat, active, onClick, onMenuToggle, ...props }, ref) => {
    return (
      <div ref={ref} className={cn("relative group", active ? "bg-accent/10" : "hover:bg-[#F3F4F6]", "transition-colors duration-200", className)} {...props}>
        <button
          className="flex w-full min-w-0 items-center gap-3 px-3 py-2.5 rounded-md border-transparent hover:bg-[#F3F4F6] transition-colors text-left"
          onClick={() => onClick(chat.id)}
          title={chat.title || "New conversation"}
        >
          <div className="flex-shrink-0 w-5 h-5 rounded-sm border border-border bg-panel flex items-center justify-center text-[10px] font-medium text-inkSecondary">
            {(chat.title || "New conversation").charAt(0).toUpperCase()}
          </div>
          <span className="truncate min-w-0 text-sm text-ink">{chat.title || "New conversation"}</span>
        </button>
        <button
          className="flex-shrink-0 w-6 h-6 rounded-md hover:bg-[#F3F4F6] transition-colors opacity-0 group-hover:opacity-100"
          onClick={(e) => { e.stopPropagation(); onMenuToggle(e) }}
          aria-label={`Options for ${chat.title || "conversation"}`}
        >
          <MoreHorizontal size={14} className="text-inkSecondary" />
        </button>
      </div>
    )
  }
)

ChatRow.displayName = "ChatRow"

export const Pagination = ({ className, page, hasMore, onLoadMore, ...props }) => {
  return (
    <div className={cn("flex items-center justify-between px-3 py-2 border-t border-border bg-[#F9FAFB]", className)} {...props}>
      <span className="text-[10px] font-medium text-inkSecondary tabular">
        {page + 1}
      </span>
      {hasMore && (
        <Button variant="ghost" size="sm" onClick={onLoadMore} disabled={!hasMore}>
          <Clock size={12} className="mr-1.5" /> Load more
        </Button>
      )}
    </div>
  )
}
