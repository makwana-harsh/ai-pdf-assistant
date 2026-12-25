import { forwardRef } from "react"
import { Menu, Sparkles, Sun, Moon, FileText } from "lucide-react"
import { cn } from "@/lib/utils"

export const Topbar = forwardRef(
  ({
    className,
    activeChat,
    sending,
    readyDocuments,
    isMobile,
    documentsCollapsed,
    documentsOpen,
    onToggleSidebar,
    onToggleDocuments,
    onToggleTheme,
    theme,
    ...props
  }, ref) => {
    const statusText = sending
      ? "Generating answer"
      : readyDocuments.length
        ? `${readyDocuments.length} source${readyDocuments.length === 1 ? "" : "s"} ready`
        : activeChat
          ? "Add documents to begin"
          : "Ready when you are"

    return (
      <header ref={ref} className={cn("h-[48px] flex items-center justify-between gap-2 px-2 border-b border-border bg-panel", className)} {...props}>
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <button
            className="flex-shrink-0 w-8 h-8 rounded-md border border-border hover:bg-[#F3F4F6] transition-colors text-inkSecondary"
            onClick={onToggleSidebar}
            aria-label={isMobile ? "Open navigation" : "Toggle navigation"}
          >
            <Menu size={16} />
          </button>
          <div className="h-3 w-px border-border flex-shrink-0" />
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <div className="w-5 h-5 rounded-sm border border-border bg-[#F3F4F6] flex items-center justify-center text-accent">
              <Sparkles size={11} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[9px] font-bold text-inkSecondary uppercase tracking-wider">Folio · Document Intelligence</span>
              <span className="text-sm font-semibold text-ink truncate">{activeChat ? activeChat.title || "New conversation" : "Ready when you are"}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={cn("inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-medium whitespace-nowrap transition-colors", sending ? "border-accent bg-[#EFF6FF] text-accent" : "border-border bg-[#F9FAFB] text-inkSecondary")}>
            <span className={cn("h-1.5 w-1.5 rounded-full", sending ? "bg-accent animate-ping" : "bg-[#4B5563]")} />
            {statusText}
          </span>
          <button
            className="w-8 h-8 rounded-md border border-border hover:bg-[#F3F4F6] transition-colors text-inkSecondary"
            onClick={onToggleDocuments}
            aria-label={documentsOpen || !documentsCollapsed ? "Hide sources panel" : "Show sources panel"}
          >
            <FileText size={16} />
          </button>
          <button
            className="w-8 h-8 rounded-md border border-border hover:bg-[#F3F4F6] transition-colors text-inkSecondary"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>
    )
  }
)

Topbar.displayName = "Topbar"
