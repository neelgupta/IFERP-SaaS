"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { AdminSubmissionsKanban } from "@/components/admin/admin-submissions-kanban"

export default function AdminSubmissionsPage() {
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

  return <AdminSubmissionsKanban />
}
