import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Verify broadcast belongs to this organization
    const broadcasts = await sql`
      SELECT id, name, "totalRecipients", "sentCount", "failedCount", status
      FROM "WhatsAppBroadcast"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
      LIMIT 1
    `

    if (broadcasts.length === 0) {
      return NextResponse.json({ error: "Broadcast not found" }, { status: 404 })
    }

    const broadcast = broadcasts[0]

    // Get all recipient records for this broadcast
    const recipients = await sql`
      SELECT 
        id, name, phone, status, "providerMessageId",
        "errorMessage", "sentAt", "deliveredAt", "readAt"
      FROM "WhatsAppBroadcastRecipient"
      WHERE "broadcastId" = ${id}
      ORDER BY "sentAt" ASC
    `

    // Calculate delivery stats
    const stats = {
      total: broadcast.totalRecipients || 0,
      sent: recipients.filter((r: any) => r.status === "sent").length,
      delivered: recipients.filter((r: any) => r.status === "delivered").length,
      read: recipients.filter((r: any) => r.status === "read").length,
      failed: recipients.filter((r: any) => r.status === "failed").length,
    }

    const deliveryRate = stats.total > 0
      ? Math.round(((stats.delivered + stats.read) / stats.total) * 100)
      : 0

    return NextResponse.json({
      broadcast: {
        id: broadcast.id,
        name: broadcast.name,
        status: broadcast.status,
      },
      recipients,
      stats,
      deliveryRate,
    })
  } catch (error) {
    console.error("Error fetching broadcast recipients:", error)
    return NextResponse.json({ error: "Failed to fetch recipients" }, { status: 500 })
  }
}
