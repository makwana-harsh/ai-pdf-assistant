import { cn } from "@/lib/utils"

export function Card({ className, children, ...props }) {
  return (
    <div className={cn("rounded-md border border-border bg-panel shadow-sm", className)} {...props}>
      {children}
    </div>
  )
}

export function CardBody({ className, children, ...props }) {
  return <div className={cn("p-4", className)} {...props}>{children}</div>
}

export function CardHeader({ className, children, ...props }) {
  return <div className={cn("flex items-center justify-between px-4 py-3 border-b border-border", className)} {...props}>{children}</div>
}

export function CardFooter({ className, children, ...props }) {
  return <div className={cn("flex items-center justify-between px-4 py-3 border-t border-border bg-[#F9FAFB]", className)} {...props}>{children}</div>
}
