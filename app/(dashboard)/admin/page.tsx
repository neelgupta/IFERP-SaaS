"use client"

import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { AdminDashboard } from "@/components/admin/admin-dashboard"
import { useEffect } from "react"

export default function AdminPage() {
  const { userRole } = useRole()
  const router = useRouter()

  useEffect(() => {
    console.log("[v0] AdminPage: User role is", userRole)
    if (userRole !== "ADMIN") {
      console.log("[v0] Access denied: User role is", userRole, "but ADMIN required")
      router.push("/dashboard")
    }
  }, [userRole, router])

  if (userRole !== "ADMIN") {
    return null
  }

  return <AdminDashboard />
}
