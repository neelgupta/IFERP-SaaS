import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

const DEMO_MODE = !process.env.DATABASE_URL

// Mock check data for demo mode
const mockChecks = [
  {
    id: "check-1",
    name: "API Health Check",
    type: "API",
    frequency: 5,
    locations: ["us-east-1", "eu-west-1"],
    status: "passing",
    lastRunAt: new Date(Date.now() - 2 * 60000).toISOString(),
    responseTime: 145,
    uptime: 99.98,
  },
  {
    id: "check-2",
    name: "Homepage E2E Test",
    type: "BROWSER",
    frequency: 10,
    locations: ["us-east-1"],
    status: "passing",
    lastRunAt: new Date(Date.now() - 5 * 60000).toISOString(),
    responseTime: 2340,
    uptime: 99.95,
  },
  {
    id: "check-3",
    name: "Login Flow Check",
    type: "BROWSER",
    frequency: 15,
    locations: ["us-east-1", "eu-west-1", "ap-south-1"],
    status: "passing",
    lastRunAt: new Date(Date.now() - 8 * 60000).toISOString(),
    responseTime: 3120,
    uptime: 99.92,
  },
  {
    id: "check-4",
    name: "Newsletter API",
    type: "API",
    frequency: 5,
    locations: ["us-east-1"],
    status: "degraded",
    lastRunAt: new Date(Date.now() - 1 * 60000).toISOString(),
    responseTime: 890,
    uptime: 98.5,
  },
]

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    console.log("[v0] Checkly checks: demoRole =", demoRole, "DEMO_MODE =", DEMO_MODE)

    if (demoRole === "superadmin") {
      return NextResponse.json({
        checks: mockChecks,
        summary: {
          total: mockChecks.length,
          passing: mockChecks.filter((c) => c.status === "passing").length,
          failing: mockChecks.filter((c) => c.status === "failing").length,
          degraded: mockChecks.filter((c) => c.status === "degraded").length,
        },
      })
    }

    return NextResponse.json({ error: "Unauthorized. Super admin access required." }, { status: 403 })
  } catch (error) {
    console.error("[v0] Checkly checks fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch Checkly checks" }, { status: 500 })
  }
}
