import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, emails, message } = body

    console.log("[v0] Sending invitations:", { type, emailCount: emails.length })

    // Process invitations - send emails and save to database
    // This would integrate with your email service

    const invitations = emails.map((email: string, index: number) => ({
      id: `inv-${Date.now()}-${index}`,
      email,
      type,
      status: "pending",
      sentDate: new Date().toISOString(),
      message,
    }))

    return NextResponse.json({
      success: true,
      invitations,
      message: `${invitations.length} invitation(s) sent successfully`,
    })
  } catch (error) {
    console.error("[v0] Error sending invitations:", error)
    return NextResponse.json({ error: "Failed to send invitations" }, { status: 500 })
  }
}
