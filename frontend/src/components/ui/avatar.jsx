import { forwardRef } from "react"
import { cn } from "@/lib/utils"

export const Avatar = forwardRef(({ className, size = "md", src, fallback, ...props }, ref) => {
  const sizes = { sm: "w-6 h-6 text-xs", md: "w-8 h-8 text-sm", lg: "w-10 h-10 text-base" }
  const base = "flex-shrink-0 flex items-center justify-center rounded-full border border-border bg-panel text-inkSecondary font-medium overflow-hidden"

  return (
    <div ref={ref} className={cn(base, sizes[size], className)} {...props}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : fallback}
    </div>
  )
})

Avatar.displayName = "Avatar"

export function MonogramAvatar({ className, user, size = "md" }) {
  const initial = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase() || "?"
  return (
    <Avatar className={className} size={size} fallback={initial} />
  )
}

MonogramAvatar.displayName = "MonogramAvatar"
