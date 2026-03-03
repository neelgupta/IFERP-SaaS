import { getSLADeadline, isSLABreached } from "@/lib/services/support-tier"
import type { SupportTier, TicketPriority } from "@/lib/types/support"
import { AlertCircle, Clock } from "lucide-react"

interface SLAIndicatorProps {
  tier: SupportTier
  priority: TicketPriority
  createdAt: string
  status: string
}

export function SLAIndicator({ tier, priority, createdAt, status }: SLAIndicatorProps) {
  if (status === "RESOLVED" || status === "CLOSED") {
    return null
  }

  const createdDate = new Date(createdAt)
  const deadline = getSLADeadline(tier, priority, createdDate)
  const breached = isSLABreached(tier, priority, createdDate)

  const now = new Date()
  const hoursRemaining = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / (1000 * 60 * 60)))
  const minutesRemaining = Math.max(
    0,
    Math.floor(((deadline.getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60)),
  )

  if (breached) {
    return (
      <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
        <AlertCircle className="h-4 w-4" />
        <span className="text-sm font-medium">SLA Breached</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Clock className="h-4 w-4" />
      <span className="text-sm">
        SLA: {hoursRemaining}h {minutesRemaining}m remaining
      </span>
    </div>
  )
}
