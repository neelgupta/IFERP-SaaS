import { Badge } from "@/components/ui/badge"
import type { TicketStatus } from "@/lib/types/support"

interface TicketStatusBadgeProps {
  status: TicketStatus
}

export function TicketStatusBadge({ status }: TicketStatusBadgeProps) {
  const variants: Record<
    TicketStatus,
    { variant: "default" | "secondary" | "destructive" | "outline"; label: string }
  > = {
    OPEN: { variant: "destructive", label: "Open" },
    IN_PROGRESS: { variant: "default", label: "In Progress" },
    RESOLVED: { variant: "secondary", label: "Resolved" },
    CLOSED: { variant: "outline", label: "Closed" },
  }

  const { variant, label } = variants[status]

  return <Badge variant={variant}>{label}</Badge>
}
