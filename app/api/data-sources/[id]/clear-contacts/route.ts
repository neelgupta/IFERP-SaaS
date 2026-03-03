import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: dataSourceId } = await params

    if (!dataSourceId) {
      return NextResponse.json({ error: "Data source ID is required" }, { status: 400 })
    }

    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify the data source belongs to this organization
    const sourceCheck = await sql`
      SELECT id, name FROM external_data_sources 
      WHERE id = ${dataSourceId} AND "organizationId" = ${organizationId}
    `

    if (!sourceCheck || sourceCheck.length === 0) {
      return NextResponse.json({ error: "Data source not found" }, { status: 404 })
    }

    // Delete all contacts for this data source
    const deleteResult = await sql`
      DELETE FROM synced_contacts 
      WHERE "dataSourceId" = ${dataSourceId} AND "organizationId" = ${organizationId}
    `

    await sql`
      DELETE FROM data_source_segments 
      WHERE "dataSourceId" = ${dataSourceId} AND "organizationId" = ${organizationId}
    `

    await sql`
      UPDATE external_data_sources 
      SET "recordCount" = 0, "mappingConfig" = NULL, "updatedAt" = NOW()
      WHERE id = ${dataSourceId} AND "organizationId" = ${organizationId}
    `

    return NextResponse.json({
      success: true,
      message: `Cleared all contacts, segments, and field mappings from ${sourceCheck[0].name}`,
      deletedCount: deleteResult?.length || 0,
    })
  } catch (error) {
    console.error("[v0] Clear contacts error:", error)
    return NextResponse.json({ error: "Failed to clear contacts" }, { status: 500 })
  }
}
