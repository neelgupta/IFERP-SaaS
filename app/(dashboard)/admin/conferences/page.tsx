"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { AdminConferencesList } from "@/components/admin/admin-conferences-list"

export default function AdminConferencesPage() {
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

  return <AdminConferencesList />
}
