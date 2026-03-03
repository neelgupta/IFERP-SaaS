"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { EmailTemplatesManager } from "@/components/admin/email-templates-manager"
import type { EmailTemplate } from "@/lib/data/admin-email-templates-stats"

export default function EmailTemplatesPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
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
    const fetchTemplates = async () => {
      try {
        const response = await fetch("/api/admin/email-templates")
        const data = await response.json()
        setTemplates(data.templates || [])
      } catch (error) {
        console.error("Failed to fetch email templates:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchTemplates()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return <EmailTemplatesManager templates={templates} />
}
