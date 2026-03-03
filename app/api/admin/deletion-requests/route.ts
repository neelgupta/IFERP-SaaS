import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { logAuditEvent } from "@/lib/messaging/audit-logger"

const sql = neon(process.env.DATABASE_URL!)

// GET - Check existing deletion request for the organization
export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can view deletion requests" }, { status: 403 })
    }

    const result = await sql`
      SELECT 
        dr.*,
        u."firstName" || ' ' || u."lastName" as "requestedByName",
        u.email as "requestedByEmail"
      FROM deletion_requests dr
      JOIN "User" u ON dr."requestedById" = u.id
      WHERE dr."organizationId" = ${tenant.id}
        AND dr.status IN ('PENDING', 'APPROVED')
      ORDER BY dr."requestedAt" DESC
      LIMIT 1
    `

    return NextResponse.json({ request: result[0] || null })
  } catch (error: any) {
    console.error("Error fetching deletion request:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST - Submit a new deletion request
export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can request organization deletion" }, { status: 403 })
    }

    const body = await request.json()
    const { reason, acknowledgment } = body

    if (!reason || reason.trim().length < 10) {
      return NextResponse.json({ error: "Please provide a detailed reason (at least 10 characters)" }, { status: 400 })
    }

    if (!acknowledgment) {
      return NextResponse.json({ error: "You must acknowledge the data deletion terms" }, { status: 400 })
    }

    // Check for existing pending request
    const existing = await sql`
      SELECT id FROM deletion_requests 
      WHERE "organizationId" = ${tenant.id} 
        AND status IN ('PENDING', 'APPROVED')
    `

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "A deletion request is already pending for this organization" },
        { status: 400 },
      )
    }

    // Calculate scheduled deletion date (30 days from now)
    const scheduledDeletionAt = new Date()
    scheduledDeletionAt.setDate(scheduledDeletionAt.getDate() + 30)

    // Create deletion request
    const result = await sql`
      INSERT INTO deletion_requests (
        "organizationId",
        "requestedById",
        "reason",
        "status",
        "requestedAt",
        "scheduledDeletionAt"
      ) VALUES (
        ${tenant.id},
        ${session.userId},
        ${reason.trim()},
        'PENDING',
        NOW(),
        ${scheduledDeletionAt.toISOString()}
      )
      RETURNING *
    `

    // Update organization status
    await sql`
      UPDATE "Organization" 
      SET status = 'PENDING_DELETION', "updatedAt" = NOW()
      WHERE id = ${tenant.id}
    `

    // Log audit event
    await logAuditEvent({
      organizationId: tenant.id,
      userId: session.userId,
      userName: session.name || session.email,
      userRole: session.role,
      action: "DELETION_REQUEST_SUBMITTED",
      resourceType: "ORGANIZATION",
      resourceId: tenant.id,
      severity: "HIGH",
      details: { reason: reason.trim(), scheduledDeletionAt: scheduledDeletionAt.toISOString() },
      ipAddress: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
    })

    return NextResponse.json({
      success: true,
      request: result[0],
      message: `Deletion request submitted. Your organization will be deleted on ${scheduledDeletionAt.toLocaleDateString()} unless cancelled.`,
    })
  } catch (error: any) {
    console.error("Error submitting deletion request:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
