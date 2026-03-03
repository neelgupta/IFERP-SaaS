import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { logAuditEvent } from "@/lib/messaging/audit-logger"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can cancel deletion requests" }, { status: 403 })
    }

    // Verify the request belongs to this organization
    const existing = await sql`
      SELECT * FROM deletion_requests 
      WHERE id = ${id} 
        AND "organizationId" = ${tenant.id}
        AND status = 'PENDING'
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: "Deletion request not found or cannot be cancelled" }, { status: 404 })
    }

    // Cancel the request
    await sql`
      UPDATE deletion_requests 
      SET status = 'CANCELLED', "updatedAt" = NOW()
      WHERE id = ${id}
    `

    // Restore organization status
    await sql`
      UPDATE "Organization" 
      SET status = 'ACTIVE', "updatedAt" = NOW()
      WHERE id = ${tenant.id}
    `

    // Log audit event
    await logAuditEvent({
      organizationId: tenant.id,
      userId: session.userId,
      userName: session.name || session.email,
      userRole: session.role,
      action: "DELETION_REQUEST_CANCELLED",
      resourceType: "ORGANIZATION",
      resourceId: tenant.id,
      severity: "MEDIUM",
      details: { requestId: id },
      ipAddress: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
    })

    return NextResponse.json({
      success: true,
      message: "Deletion request cancelled. Your organization is now active again.",
    })
  } catch (error: any) {
    console.error("Error cancelling deletion request:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
