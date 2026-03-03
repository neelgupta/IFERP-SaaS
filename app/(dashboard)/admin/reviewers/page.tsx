"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { AdminReviewersList } from "@/components/admin/admin-reviewers-list"

export default function AdminReviewersPage() {
  const router = useRouter()
  const { userRole } = useRole()

  useEffect(() => {
    console.log("[v0] AdminReviewersPage: User role is", userRole)

    if (userRole !== "ADMIN") {
      console.log("[v0] AdminReviewersPage: Redirecting non-admin user")
      router.push("/dashboard")
    }
  }, [userRole, router])

  if (userRole !== "ADMIN") {
    return null
  }

  return <AdminReviewersList />
}
