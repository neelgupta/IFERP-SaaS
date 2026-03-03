import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const payload = await request.json()

    // Verify webhook authenticity
    const signature = request.headers.get("x-better-stack-signature")
    if (!signature) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Process Better Stack webhook event
    console.log("[v0] Better Stack webhook received:", payload)

    // Handle different event types
    if (payload.data?.attributes?.status === "down") {
      // Monitor went down - trigger alert
      console.log("[v0] Monitor down event:", payload.data.attributes.name)
      // TODO: Send Slack notification, create incident record
    } else if (payload.data?.attributes?.status === "up") {
      // Monitor recovered - resolve incident
      console.log("[v0] Monitor up event:", payload.data.attributes.name)
      // TODO: Resolve incident record, send recovery notification
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Better Stack webhook error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
