import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId

    // Query users who have messaging access OR are sales team members
    const users = await sql`
      SELECT 
        id,
        email,
        "firstName",
        "lastName",
        role,
        "isActive",
        "hasMessagingAccess",
        "hasNewsletterAccess",
        "invitationAcceptedAt",
        "lastLoginAt",
        "invitedAt",
        "createdAt"
      FROM "User"
      WHERE "organizationId" = ${organizationId}
        AND (
          role = 'SALES_TEAM' 
          OR "hasMessagingAccess" = true 
          OR "hasNewsletterAccess" = true
        )
      ORDER BY "createdAt" DESC
    `

    return NextResponse.json({ users })
  } catch (error) {
    console.error("[v0] Error in GET /api/admin/users:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
