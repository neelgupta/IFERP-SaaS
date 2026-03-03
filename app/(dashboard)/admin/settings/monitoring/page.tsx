"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { MonitoringSettings } from "@/components/admin/monitoring-settings"

export default function MonitoringSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  return <MonitoringSettings />
}
