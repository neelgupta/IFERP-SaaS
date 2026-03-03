import { type NextRequest, NextResponse } from "next/server"
import { getRequestContext } from "@/lib/api-helpers"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    let isAuthorized = false

    // Allow access if Super Admin
    if (demoRole === "superadmin") {
      isAuthorized = true
    } else {
      // Fall back to regular session auth
      try {
        const { organizationId } = await getRequestContext(request)
        if (organizationId) {
          isAuthorized = true
        }
      } catch {
        // Session auth failed
      }
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Mock data for demo - in production would fetch from Better Stack API
    const checks = [
      {
        id: "check_1",
        name: "Newsletter API",
        url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/admin/newsletter/send`,
        status: "UP",
        uptime: 99.8,
        responseTime: 245,
        lastCheck: new Date().toISOString(),
        frequency: "5m",
      },
      {
        id: "check_2",
        name: "Messaging API",
        url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/admin/messaging/contacts`,
        status: "UP",
        uptime: 100.0,
        responseTime: 156,
        lastCheck: new Date().toISOString(),
        frequency: "5m",
      },
      {
        id: "check_3",
        name: "Auth Service",
        url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/auth/login`,
        status: "UP",
        uptime: 99.9,
        responseTime: 189,
        lastCheck: new Date().toISOString(),
        frequency: "5m",
      },
      {
        id: "check_4",
        name: "Permission Service",
        url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/admin/permissions`,
        status: "UP",
        uptime: 99.5,
        responseTime: 312,
        lastCheck: new Date().toISOString(),
        frequency: "5m",
      },
    ]

    return NextResponse.json({
      checks,
      overallUptime: 99.8,
      totalMonitors: checks.length,
      activeMonitors: checks.filter((c) => c.status === "UP").length,
    })
  } catch (error) {
    console.error("[v0] Better Stack checks error:", error)
    return NextResponse.json({ error: "Failed to fetch checks" }, { status: 500 })
  }
}
