import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { sql } from "@/lib/db"

// POST - Pause a broadcast
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Check if user has broadcast access
    const users = await sql`
      SELECT "hasBroadcastAccess" FROM "User" WHERE id = ${session.id}
    `
    
    if (!users[0]?.hasBroadcastAccess && session.role !== "ADMIN") {
      return NextResponse.json({ error: "No broadcast access" }, { status: 403 })
    }

    // Update broadcast status
    const broadcasts = await sql`
      UPDATE "WhatsAppBroadcast"
      SET 
        status = 'paused',
        "updatedAt" = NOW()
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
      RETURNING *
    `

    if (broadcasts.length === 0) {
      return NextResponse.json({ error: "Broadcast not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, broadcast: broadcasts[0] })
  } catch (error) {
    console.error("Error pausing broadcast:", error)
    return NextResponse.json({ error: "Failed to pause broadcast" }, { status: 500 })
  }
}
