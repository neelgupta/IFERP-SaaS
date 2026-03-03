"use client"

import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { EditorialDashboard } from "@/components/editorial/editorial-dashboard"
import { useEffect } from "react"

export default function EditorialPage() {
  const { userRole } = useRole()
  const router = useRouter()

  useEffect(() => {
    if (userRole !== "EDITORIAL") {
      console.log("[v0] Access denied: User role is", userRole, "but EDITORIAL required")
      router.push("/dashboard")
    }
  }, [userRole, router])

  if (userRole !== "EDITORIAL") {
    return null
  }

  return <EditorialDashboard />
}
