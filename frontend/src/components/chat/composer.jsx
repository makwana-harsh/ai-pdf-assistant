import { forwardRef, useState, useCallback } from "react"
import { Send, Paperclip } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export const Composer = forwardRef(
  ({ className, value, onChange, onSubmit, disabled, placeholder, onFileSelect, ...props }, ref) => {
    const [files, setFiles] = useState([])

    const handleKeyDown = useCallback(
      (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault()
          onSubmit()
        }
      },
      [onSubmit]
    )

    const handleFileChange = useCallback(
      (e) => {
        const selected = Array.from(e.target.files || [])
        setFiles(selected)
        onFileSelect?.(selected)
      },
      [onFileSelect]
    )

    return (
      <div className={cn("w-full", className)} {...props} ref={ref}>
        <form className="flex w-full flex-col gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
          <div className="relative">
            <textarea
              className="block w-full min-h-[44px] max-h-[120px] resize-none rounded-md border border-border bg-panel px-3 py-2.5 text-sm text-ink placeholder:text-inkMuted focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-60"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              placeholder={placeholder}
              rows={2}
            />
            {files.length > 0 && (
              <div className="absolute right-2 top-2 flex gap-1.5">
                {files.map((f, i) => (
                  <span key={i} className="flex h-5 w-5 items-center justify-center rounded-md border border-border bg-[#F3F4F6] text-[10px] text-inkSecondary">
                    {f.name.split(".").pop()?.toUpperCase() || "FILE"}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5 text-[10px] text-inkSecondary">
              <Paperclip size={14} className="flex-shrink-0" />
              <label className="cursor-pointer hover:text-ink">
                <input type="file" accept=".pdf,.txt" multiple className="sr-only" onChange={handleFileChange} />
                Attach files
              </label>
              {files.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setFiles([]); onFileSelect?.([]) }}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-errorBorder text-[10px] text-error hover:bg-errorBg"
                >
                  Clear
                </button>
              )}
            </div>
            <Button type="submit" disabled={disabled || !value.trim()} variant="accent" size="sm">
              <Send size={14} />
            </Button>
          </div>
        </form>
      </div>
    )
  }
)

Composer.displayName = "Composer"
