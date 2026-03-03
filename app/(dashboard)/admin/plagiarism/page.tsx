"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { PlagiarismDashboard } from "@/components/admin/plagiarism-dashboard"

interface Submission {
  id: string
  title: string
  status: string
  plagiarismScore: number | null
  plagiarismCheckedAt: Date | null
  author: { firstName: string | null; lastName: string | null; email: string }
  conference: { shortName: string }
}

interface PlagiarismReport {
  id: string
  submissionId: string
  provider: string
  score: number
  reportUrl: string | null
  createdAt: Date
}

export default function PlagiarismPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [recentReports, setRecentReports] = useState<PlagiarismReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch("/api/admin/plagiarism")
        if (!response.ok) throw new Error("Failed to fetch")

        const data = await response.json()
        setSubmissions(data.submissions || [])
        setRecentReports(data.recentReports || [])
      } catch (error) {
        console.error("Error fetching plagiarism data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>
  }

  return <PlagiarismDashboard submissions={submissions} recentReports={recentReports} />
}
