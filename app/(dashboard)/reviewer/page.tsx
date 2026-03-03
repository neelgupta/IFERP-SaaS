"use client"

import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { ReviewerDashboard } from "@/components/reviewer/reviewer-dashboard"
import { useEffect } from "react"

export default function ReviewerPage() {
  const { userRole } = useRole()
  const router = useRouter()
  const userId = "demo-reviewer-id"

  useEffect(() => {
    if (userRole !== "REVIEWER") {
      console.log("[v0] Access denied: User role is", userRole, "but REVIEWER required")
      router.push("/dashboard")
    }
  }, [userRole, router])

  if (userRole !== "REVIEWER") {
    return null
  }

  return <ReviewerDashboard userId={userId} />
}
