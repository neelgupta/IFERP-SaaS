import { getRequestContext } from "@/lib/api-helpers"
import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    // Allow access if Super Admin
    if (demoRole === "superadmin") {
      // Return mock data for Super Admin
      const incidents = [
        {
          id: "1",
          monitorName: "Newsletter API",
          status: "up" as const,
          startedAt: new Date(Date.now() - 86400000).toISOString(),
          resolvedAt: new Date(Date.now() - 82800000).toISOString(),
          durationMinutes: 60,
          errorMessage: "API timeout",
        },
        {
          id: "2",
          monitorName: "Contact Sync",
          status: "up" as const,
          startedAt: new Date(Date.now() - 3600000).toISOString(),
          resolvedAt: new Date(Date.now() - 2700000).toISOString(),
          durationMinutes: 15,
        },
      ]
      return NextResponse.json({ incidents })
    }

    // Fall back to regular session auth for non-super-admin users
    const { organizationId } = await getRequestContext(request)

    if (!organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Mock data - Replace with real database queries
    const incidents = [
      {
        id: "1",
        monitorName: "Newsletter API",
        status: "up" as const,
        startedAt: new Date(Date.now() - 86400000).toISOString(),
        resolvedAt: new Date(Date.now() - 82800000).toISOString(),
        durationMinutes: 60,
        errorMessage: "API timeout",
      },
      {
        id: "2",
        monitorName: "Contact Sync",
        status: "up" as const,
        startedAt: new Date(Date.now() - 3600000).toISOString(),
        resolvedAt: new Date(Date.now() - 2700000).toISOString(),
        durationMinutes: 15,
      },
    ]

    return NextResponse.json({ incidents })
  } catch (error) {
    console.error("[v0] Incidents fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
