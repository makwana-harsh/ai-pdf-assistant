import { cn } from "@/lib/utils"

export function Spinner({ className, size = "sm", ...props }) {
  const sizes = { sm: "h-3 w-3", md: "h-4 w-4", lg: "h-5 w-5" }
  return (
    <div className={cn("animate-spin rounded-full border-2 border-current border-t-transparent", sizes[size], className)} {...props} />
  )
}

export function EmptyState({ className, title, description, action, children, ...props }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-20 text-center", className)} {...props}>
      {children}
      {title && <h3 className="text-sm font-semibold text-ink">{title}</h3>}
      {description && <p className="text-xs text-inkSecondary max-w-[40ch]">{description}</p>}
      {action}
    </div>
  )
}
