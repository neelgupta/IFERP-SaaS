import { NextResponse, type NextRequest } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { getAllLimits, getUsageStats } from "@/lib/subscription-limits"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const [limits, stats, orgRows] = await Promise.all([
      getAllLimits(tenant.id),
      getUsageStats(tenant.id),
      sql`SELECT "subscriptionPlan" FROM "Organization" WHERE id = ${tenant.id} LIMIT 1`,
    ])

    return NextResponse.json({
      limits,
      stats,
      plan: orgRows[0]?.subscriptionPlan || "FREE",
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
