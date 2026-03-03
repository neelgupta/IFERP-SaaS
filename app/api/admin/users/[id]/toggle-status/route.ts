import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[v0] POST /api/admin/users/[id]/toggle-status: Starting for id:", params.id)

    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await sql`
      SELECT id, email, "isActive"
      FROM "User"
      WHERE id = ${params.id} AND "organizationId" = ${session.organizationId}
    `

    if (users.length === 0) {
      console.log("[v0] User not found for id:", params.id)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = users[0]
    const newStatus = !user.isActive
    console.log("[v0] Toggling status for user:", user.email, "from", user.isActive, "to", newStatus)

    // Update the user's active status
    const updatedUsers = await sql`
      UPDATE "User"
      SET "isActive" = ${newStatus}, "updatedAt" = NOW()
      WHERE id = ${params.id}
      RETURNING id, email, "isActive"
    `

    console.log("[v0] Status updated successfully for:", user.email)
    return NextResponse.json({
      user: updatedUsers[0],
      message: newStatus ? "User activated successfully" : "User suspended successfully",
    })
  } catch (error) {
    console.error("[v0] Error toggling status:", error)
    return NextResponse.json({ error: "Failed to toggle status" }, { status: 500 })
  }
}
