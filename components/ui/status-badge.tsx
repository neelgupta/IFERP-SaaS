import { cn } from "@/lib/utils"

type StatusType = string

interface StatusBadgeProps {
  status: StatusType
  className?: string
}

const statusStyles: Record<string, string> = {
  // Submission statuses
  DRAFT: "bg-gray-50 text-gray-700 border-gray-300",
  UNDER_REVIEW: "bg-yellow-50 text-yellow-700 border-yellow-300",
  REVISION_REQUIRED: "bg-orange-50 text-orange-700 border-orange-300",
  REVISION_REQUESTED: "bg-orange-50 text-orange-700 border-orange-300",
  RESUBMITTED: "bg-purple-50 text-purple-700 border-purple-300",
  ACCEPTED: "bg-green-50 text-green-700 border-green-300",
  REJECTED: "bg-red-50 text-red-700 border-red-300",
  WITHDRAWN: "bg-gray-50 text-gray-600 border-gray-300",
  CAMERA_READY: "bg-cyan-50 text-cyan-700 border-cyan-300",
  PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-300",

  // Review statuses
  PENDING: "bg-gray-50 text-gray-700 border-gray-300",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-300",
  COMPLETED: "bg-green-50 text-green-700 border-green-300",
  DECLINED: "bg-red-50 text-red-700 border-red-300",

  // Payment statuses
  PROCESSING: "bg-yellow-50 text-yellow-700 border-yellow-300",
  FAILED: "bg-red-50 text-red-700 border-red-300",
  REFUNDED: "bg-gray-50 text-gray-700 border-gray-300",
}

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  UNDER_REVIEW: "Under Review",
  REVISION_REQUIRED: "Revision Required",
  REVISION_REQUESTED: "Revision Requested",
  RESUBMITTED: "Resubmitted",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  CAMERA_READY: "Camera Ready",
  PUBLISHED: "Published",
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  DECLINED: "Declined",
  PROCESSING: "Processing",
  FAILED: "Failed",
  REFUNDED: "Refunded",
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium",
        statusStyles[status] || "bg-gray-50 text-gray-700 border-gray-300",
        className,
      )}
    >
      {statusLabels[status] || status}
    </span>
  )
}
