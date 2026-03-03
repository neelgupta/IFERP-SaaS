import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST() {
  try {
    // Check for Super Admin authentication
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    if (demoRole !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // In production, this would use the actual logger
    // For now, we'll simulate a successful test log
    const testLogEntry = {
      type: "test_log",
      message: "Test log entry from IFERP Platform",
      timestamp: new Date().toISOString(),
      level: "info",
      source: "super-admin-settings",
      metadata: {
        action: "logtail_test",
        platform: "iferp",
        environment: process.env.NODE_ENV,
      },
    }

    // Log to console for demo purposes
    console.log("[Logtail Test]", JSON.stringify(testLogEntry, null, 2))

    return NextResponse.json({
      success: true,
      message: "Test log sent successfully",
      logEntry: testLogEntry,
    })
  } catch (error) {
    console.error("[Logtail Test Error]", error)
    return NextResponse.json({ error: "Failed to send test log" }, { status: 500 })
  }
}
