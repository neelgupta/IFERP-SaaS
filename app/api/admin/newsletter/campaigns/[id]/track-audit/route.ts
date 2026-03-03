import { type NextRequest, NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"
import { logAuditEvent } from "@/lib/messaging/audit-logger"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId, user } = await getRequestContext(request)
    const { id: campaignId } = await params
    const { action, campaignTitle, metadata } = await request.json()

    await logAuditEvent({
      organizationId,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      action: action as any,
      actionCategory: "NEWSLETTER",
      targetType: "CAMPAIGN",
      targetId: campaignId,
      targetName: campaignTitle,
      description: `${action.replace(/_/g, " ")} campaign: ${campaignTitle}`,
      severity: action === "CAMPAIGN_DELETED" ? "HIGH" : "INFO",
      metadata: {
        ...metadata,
        campaignId,
        userRole: user.role,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Failed to track audit:", error)
    return NextResponse.json({ error: "Failed to track audit" }, { status: 500 })
  }
}
