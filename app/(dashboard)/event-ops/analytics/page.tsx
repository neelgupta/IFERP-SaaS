"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { EventManagerAnalytics } from "@/components/event-ops/event-ops-analytics"
import { isEventOpsRole } from "@/lib/role-utils"

export default function EventOpsAnalyticsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()

  useEffect(() => {
    const hasEventOpsRole = userRoles.some((r) => isEventOpsRole(r))
    if (!hasEventOpsRole) {
      router.push("/dashboard")
    }
    if (!isEventOpsRole(activeRole)) {
      const eventRole = userRoles.find((r) => isEventOpsRole(r))
      if (eventRole) setActiveRole(eventRole)
    }
  }, [activeRole, setActiveRole, userRoles, router])

  return <EventManagerAnalytics />
}
