import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { logAuditEvent } from "@/lib/messaging/audit-logger"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession()

    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { reason } = body

    if (!reason || reason.trim().length < 5) {
      return NextResponse.json({ error: "Please provide a rejection reason" }, { status: 400 })
    }

    const existing = await sql`
      SELECT dr.*, o.name as "orgName"
      FROM deletion_requests dr
      JOIN "Organization" o ON dr."organizationId" = o.id
      WHERE dr.id = ${id} AND dr.status = 'PENDING'
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: "Request not found or not pending" }, { status: 404 })
    }

    await sql`
      UPDATE deletion_requests 
      SET 
        status = 'REJECTED', 
        "rejectionReason" = ${reason.trim()},
        "approvedById" = ${session.userId},
        "approvedAt" = NOW(),
        "updatedAt" = NOW()
      WHERE id = ${id}
    `

    // Restore organization status
    await sql`
      UPDATE "Organization" 
      SET status = 'ACTIVE', "updatedAt" = NOW()
      WHERE id = ${existing[0].organizationId}
    `

    await logAuditEvent({
      organizationId: existing[0].organizationId,
      userId: session.userId,
      userName: session.name || session.email,
      userRole: session.role,
      action: "DELETION_REQUEST_REJECTED",
      resourceType: "ORGANIZATION",
      resourceId: existing[0].organizationId,
      severity: "HIGH",
      details: { requestId: id, organizationName: existing[0].orgName, rejectionReason: reason.trim() },
      ipAddress: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
    })

    return NextResponse.json({ success: true, message: "Deletion request rejected" })
  } catch (error: any) {
    console.error("Error rejecting deletion request:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
