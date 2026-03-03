"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { ConferencesManagement } from "@/components/event-ops/conferences-management"
import { isEventOpsRole } from "@/lib/role-utils"

export default function EventOpsConferencesPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles, userRole } = useRole()

  useEffect(() => {
    const hasEventOpsRole = userRoles.some((r) => isEventOpsRole(r))
    if (!hasEventOpsRole) {
      router.push("/dashboard")
    }
    if (!isEventOpsRole(activeRole)) {
      // Set to the actual role the user has
      const eventRole = userRoles.find((r) => isEventOpsRole(r))
      if (eventRole) setActiveRole(eventRole)
    }
  }, [activeRole, setActiveRole, userRoles, router])

  return <ConferencesManagement />
}
