import { NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = 25
    const offset = (page - 1) * limit

    const logs = await sql`
      SELECT id, type, description, "authStatus" as status,
             "connectionConfig" as details, "createdAt"
      FROM external_data_sources
      WHERE "organizationId" = ${orgId}
        AND type LIKE 'zoho_crm_log%'
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    const countResult = await sql`
      SELECT COUNT(*) as total
      FROM external_data_sources
      WHERE "organizationId" = ${orgId}
        AND type LIKE 'zoho_crm_log%'
    `

    return NextResponse.json({
      logs: logs.map((l: any) => ({
        id: l.id,
        type: l.type?.replace("zoho_crm_log_", "") || "sync",
        description: l.description,
        status: l.status || "info",
        details: l.details,
        createdAt: l.createdAt,
      })),
      total: parseInt(countResult[0]?.total || "0"),
      page,
      totalPages: Math.ceil(parseInt(countResult[0]?.total || "0") / limit),
    })
  } catch (error) {
    console.error("Error fetching sync logs:", error)
    return NextResponse.json({ error: "Failed to fetch sync logs" }, { status: 500 })
  }
}
