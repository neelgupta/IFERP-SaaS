import { NextResponse } from "next/server"

export async function POST() {
  try {
    // Since we're using mock data and client-side state management,
    // just return success. The notification list component handles state locally.
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Mark all read error:", error)
    return NextResponse.json({ error: "Failed to mark all as read" }, { status: 500 })
  }
}
