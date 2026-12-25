import { forwardRef, useState, useCallback } from "react"
import { Plus, Search, X, Sparkles, LogOut, Edit2, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChatRow, Pagination } from "@/components/chat/chat-row"

export const Sidebar = forwardRef(
  ({
    className,
    user,
    chats,
    chatsHaveMore,
    activeChatId,
    loading,
    onCreateChat,
    onSelectChat,
    onRenameChat,
    onDeleteChat,
    onLoadMoreChats,
    onLogout,
    sidebarOpen,
    onToggleSidebar,
    isMobile,
    ...props
  }, ref) => {
    const [openChatMenuId, setOpenChatMenuId] = useState(null)
    const [searchQuery, setSearchQuery] = useState("")

    const filteredChats = chats.filter((chat) =>
      chat.title?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleMenuToggle = useCallback((chatId) => {
      if (openChatMenuId === chatId) {
        setOpenChatMenuId(null)
        return
      }
      setOpenChatMenuId(chatId)
    }, [openChatMenuId])

    const initials = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase() || "?"

    return (
      <aside ref={ref} className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col w-[260px] border-r border-border bg-panel transition-transform duration-300",
        isMobile && !sidebarOpen ? "-translate-x-full" : "translate-x-0",
        className
      )} {...props}>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-ink" />
            <span className="text-sm font-bold text-ink tracking-tight">Folio<span className="text-accent">.</span></span>
          </div>
          {isMobile && (
            <button className="p-1.5 rounded-md hover:bg-[#F3F4F6] transition-colors text-inkSecondary" onClick={onToggleSidebar} aria-label="Close navigation">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-thin">
          <div className="space-y-2">
            <Button variant="accent" size="sm" className="w-full" onClick={onCreateChat} disabled={loading}>
              <Plus className="h-3.5 w-3.5 mr-2" /> New chat
            </Button>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-inkMuted" />
              <Input
                className="input pl-8"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="flex items-center justify-between px-2 text-[10px] font-semibold text-inkSecondary uppercase tracking-wider">
              <span>Recent conversations</span>
              <span className="tabular">{chats.length}</span>
            </span>

            <div className="space-y-1">
              {filteredChats.length === 0 && (
                <div className="px-2 py-3 text-center text-[10px] text-inkMuted">No conversations found</div>
              )}
              {filteredChats.map((chat) => (
                <div key={chat.id} className="relative">
                  <ChatRow
                    chat={chat}
                    active={chat.id === activeChatId}
                    onClick={onSelectChat}
                    onMenuToggle={() => handleMenuToggle(chat.id)}
                  />
                  {openChatMenuId === chat.id && (
                    <div className="absolute z-50 w-48 rounded-md border border-border bg-panel shadow-sm p-1 mt-1 animate-[fade-in_0.15s_ease-out]">
                      <button
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-[#F3F4F6] rounded-md"
                        onClick={() => { onRenameChat(chat); setOpenChatMenuId(null) }}
                      >
                        <Edit2 size={14} className="mr-1.5 text-inkMuted" /> Rename
                      </button>
                      <button
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-error hover:bg-errorBg hover:text-error rounded-md"
                        onClick={() => { onDeleteChat(chat); setOpenChatMenuId(null) }}
                      >
                        <Trash2 size={14} className="mr-1.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {chatsHaveMore && (
              <Pagination page={Math.floor(chats.length / 20)} hasMore={chatsHaveMore} onLoadMore={onLoadMoreChats} />
            )}
          </div>
        </div>

        <div className="border-t border-border pt-3 px-3">
          <div className="flex items-center gap-2.5 px-1 py-2.5 rounded-md hover:bg-[#F3F4F6] transition-colors group cursor-pointer">
            <div className="w-6 h-6 rounded-full border border-border bg-panel flex items-center justify-center text-xs font-medium text-ink group-hover:text-accent transition-colors">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-ink truncate">{user?.name || user?.email}</div>
              <div className="text-[10px] text-inkSecondary truncate">@{user?.username || user?.email}</div>
            </div>
            <button
              className="flex items-center gap-1 px-1.5 py-1 rounded-md text-xs text-error hover:bg-errorBg hover:text-error transition-colors"
              onClick={onLogout}
            >
              <LogOut size={12} className="mr-1" /> Sign out
            </button>
          </div>
        </div>
      </aside>
    )
  }
)

Sidebar.displayName = "Sidebar"
