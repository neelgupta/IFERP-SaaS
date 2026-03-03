import { type NextRequest, NextResponse } from "next/server"
import { getAuditLogs, getViolationStats, type AuditSeverity } from "@/lib/messaging/audit-logger"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
    } catch (error) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = sessionData.organizationId
    if (!organizationId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Check if user has admin role
    const userRole = sessionData.session?.role
    if (!["SUPER_ADMIN", "ORG_ADMIN", "ADMIN"].includes(userRole || "")) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)

    const action = searchParams.get("type") || searchParams.get("action")
    const severity = searchParams.get("severity") as AuditSeverity | null
    const userId = searchParams.get("userId")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const limit = searchParams.get("limit")
    const offset = searchParams.get("offset")
    const statsOnly = searchParams.get("statsOnly") === "true"

    // If stats only, return violation statistics
    if (statsOnly) {
      const stats = await getViolationStats({
        organizationId,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      })
      return NextResponse.json({ stats })
    }

    const result = await getAuditLogs({
      organizationId,
      action: action || undefined,
      severity: severity || undefined,
      userId: userId || undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? Number.parseInt(limit) : 50,
      offset: offset ? Number.parseInt(offset) : 0,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("[API] Error fetching audit logs:", error)
    return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 })
  }
}
