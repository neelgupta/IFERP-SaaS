"use client"

import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { EventManagerDashboard } from "@/components/event-ops/event-ops-dashboard"
import { useEffect } from "react"
import { isEventOpsRole } from "@/lib/role-utils"

export default function EventOpsPage() {
  const { userRole } = useRole()
  const router = useRouter()

  useEffect(() => {
    if (!isEventOpsRole(userRole)) {
      router.push("/dashboard")
    }
  }, [userRole, router])

  if (!isEventOpsRole(userRole)) {
    return null
  }

  return <EventManagerDashboard />
}
