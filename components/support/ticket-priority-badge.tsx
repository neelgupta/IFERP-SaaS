import { Badge } from "@/components/ui/badge"
import type { TicketPriority } from "@/lib/types/support"

interface TicketPriorityBadgeProps {
  priority: TicketPriority
}

export function TicketPriorityBadge({ priority }: TicketPriorityBadgeProps) {
  const variants: Record<TicketPriority, { className: string; label: string }> = {
    NORMAL: { className: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300", label: "Normal" },
    HIGH: { className: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300", label: "High" },
    CRITICAL: { className: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300", label: "Critical" },
  }

  const { className, label } = variants[priority]

  return <Badge className={className}>{label}</Badge>
}
