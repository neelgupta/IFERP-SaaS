import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

interface UpdateRequest {
  firstName?: string
  lastName?: string
  hasMessagingAccess?: boolean
  hasNewsletterAccess?: boolean
  hasWhatsAppAccess?: boolean
  hasBroadcastAccess?: boolean
  isActive?: boolean
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[v0] PUT /api/admin/users/[id]: Starting for user", params.id)

    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body: UpdateRequest = await request.json()
    const organizationId = session.organizationId

    const existingUsers = await sql`
      SELECT id FROM "User" 
      WHERE id = ${params.id} AND "organizationId" = ${organizationId}
    `

    if (existingUsers.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (body.hasMessagingAccess === false && body.hasNewsletterAccess === false && body.hasWhatsAppAccess === false && body.hasBroadcastAccess === false) {
      return NextResponse.json({ error: "At least one feature access must be enabled" }, { status: 400 })
    }

    const updatedUsers = await sql`
      UPDATE "User"
      SET
        "firstName" = COALESCE(${body.firstName ?? null}, "firstName"),
        "lastName" = COALESCE(${body.lastName ?? null}, "lastName"),
        "hasMessagingAccess" = COALESCE(${body.hasMessagingAccess ?? null}, "hasMessagingAccess"),
        "hasNewsletterAccess" = COALESCE(${body.hasNewsletterAccess ?? null}, "hasNewsletterAccess"),
        "hasWhatsAppAccess" = COALESCE(${body.hasWhatsAppAccess ?? null}, "hasWhatsAppAccess"),
        "hasBroadcastAccess" = COALESCE(${body.hasBroadcastAccess ?? null}, "hasBroadcastAccess"),
        "isActive" = COALESCE(${body.isActive ?? null}, "isActive"),
        "updatedAt" = NOW()
      WHERE id = ${params.id} AND "organizationId" = ${organizationId}
      RETURNING *
    `

    return NextResponse.json({ user: updatedUsers[0] })
  } catch (error) {
    console.error("[v0] Error in PUT /api/admin/users/[id]:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[v0] DELETE /api/admin/users/[id]: Starting for user", params.id)

    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId

    // Also removed the role: "SALES_TEAM" filter - allow deleting any messaging/newsletter user
    const existingUsers = await sql`
      SELECT id, role FROM "User" 
      WHERE id = ${params.id} 
        AND "organizationId" = ${organizationId}
        AND (role = 'SALES_TEAM' OR "hasMessagingAccess" = true OR "hasNewsletterAccess" = true)
    `

    if (existingUsers.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Don't allow deleting ADMIN users from this endpoint
    if (existingUsers[0].role === "ADMIN") {
      return NextResponse.json({ error: "Cannot delete admin users from this page" }, { status: 403 })
    }

    await sql`
      DELETE FROM "User" 
      WHERE id = ${params.id} AND "organizationId" = ${organizationId}
    `

    console.log("[v0] User deleted successfully:", params.id)
    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    console.error("[v0] Error in DELETE /api/admin/users/[id]:", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
