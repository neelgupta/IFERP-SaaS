"use client"

import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { SessionManagement } from "@/components/admin/session-management"
import { useEffect, useState } from "react"

export default function SessionsClientPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [sessions, setSessions] = useState([])
  const [conferences, setConferences] = useState([])
  const [unassignedSubmissions, setUnassignedSubmissions] = useState([])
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
        // Fetch sessions
        const sessionsRes = await fetch("/api/admin/sessions")
        const sessionsData = await sessionsRes.json()

        // Fetch conferences
        const confsRes = await fetch("/api/conferences")
        const confsResponse = await confsRes.json()

        const submissionsRes = await fetch("/api/admin/submissions")
        const submissionsData = await submissionsRes.json()

        console.log("[v0] Submissions data:", submissionsData)

        const confsData = confsResponse.conferences || []

        const allSessions = Array.isArray(sessionsData.sessions) ? sessionsData.sessions : []

        const allSubmissions = Array.isArray(submissionsData.submissions) ? submissionsData.submissions : []

        console.log("[v0] All submissions:", allSubmissions)
        console.log("[v0] Filtering for ACCEPTED/CAMERA_READY with no sessionId...")

        const unassigned = allSubmissions.filter((sub: any) => {
          const isAccepted = sub.status === "ACCEPTED" || sub.status === "CAMERA_READY"
          const hasNoSession = !sub.sessionId
          console.log(
            `[v0] Submission ${sub.id}: status=${sub.status}, sessionId=${sub.sessionId}, isAccepted=${isAccepted}, hasNoSession=${hasNoSession}`,
          )
          return isAccepted && hasNoSession
        })

        console.log("[v0] Unassigned submissions:", unassigned)

        // Group sessions by conference
        const conferencesWithSessions = confsData.map((conf: any) => ({
          ...conf,
          sessions: allSessions.filter((s: any) => s.conference.id === conf.id),
        }))

        setSessions(allSessions)
        setConferences(conferencesWithSessions)
        setUnassignedSubmissions(unassigned)
      } catch (error) {
        console.error("Failed to fetch sessions data:", error)
        setSessions([])
        setConferences([])
        setUnassignedSubmissions([])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-muted-foreground">Loading sessions...</div>
      </div>
    )
  }

  return (
    <SessionManagement conferences={conferences} sessions={sessions} unassignedSubmissions={unassignedSubmissions} />
  )
}
