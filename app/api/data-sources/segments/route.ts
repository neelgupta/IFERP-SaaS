import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"

/**
 * GET /api/data-sources/segments?sourceId=xxx
 * Returns distinct plan_name values from synced_contacts for the given data source,
 * along with the count of active (non-unsubscribed) contacts per plan.
 */
export async function GET(request: NextRequest) {
  try {
    const { session } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ segments: [] })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ segments: [] })
    }

    const sql = neon(process.env.DATABASE_URL)

    const { searchParams } = new URL(request.url)
    const sourceId = searchParams.get("sourceId")

    if (!sourceId) {
      return NextResponse.json({ segments: [] })
    }

    // Resolve the actual dataSourceId -- if sourceId starts with "ds-", strip the prefix
    const dataSourceId = sourceId.startsWith("ds-") ? sourceId.substring(3) : sourceId

    // Hardcoded plan names from membership_plan_details
    const PLAN_NAMES = [
      "Professional-Free",
      "Professional-Premium",
      "Professional-Lifetime",
      "Institution-Standard",
      "Institution-Gold",
      "Institution-Prime",
      "Corporate-Premium",
      "Student-Free",
      "Student-Premium",
    ]

    // Query dynamic counts for all plans in one query (no organizationId filter -- dataSourceId is already org-scoped)
    const planCounts = await sql`
      SELECT 
        plan_name,
        COUNT(*) as active_count
      FROM synced_contacts
      WHERE "dataSourceId" = ${dataSourceId}
        AND plan_name = ANY(${PLAN_NAMES})
        AND unsubscribed_at IS NULL
        AND email IS NOT NULL
        AND email != ''
      GROUP BY plan_name
    `

    // Build a lookup map from query results
    const countMap = new Map<string, number>()
    for (const row of planCounts) {
      countMap.set(row.plan_name, parseInt(row.active_count, 10) || 0)
    }

    // Return all 9 plans with their counts (0 if no contacts)
    const segments = PLAN_NAMES.map((name) => ({
      id: `plan:${name}`,
      name,
      contactCount: countMap.get(name) || 0,
      type: "plan_name",
    }))

    return NextResponse.json({ segments })
  } catch (error) {
    console.error("[segments] Error fetching plan segments:", error)
    return NextResponse.json({ segments: [] })
  }
}
