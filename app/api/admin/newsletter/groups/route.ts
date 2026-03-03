import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasAnyRole } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    console.log("[v0] Newsletter groups GET - tenant:", {
      tenantId: tenant?.id,
      tenantName: tenant?.name,
      sessionOrgId: session?.organizationId,
    })

    if (!session || !tenant || !hasAnyRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    const organizationId = session.organizationId || tenant.id

    console.log("[v0] Newsletter groups - using organizationId:", organizationId)

    // 1. Get manual newsletter groups
    const manualGroups = await sql`
      SELECT g.*
      FROM newsletter_groups g
      WHERE g.organization_id = ${organizationId}::uuid
        AND g.is_active = true
      ORDER BY g.name ASC
    `

    console.log("[v0] Manual groups found:", manualGroups?.length || 0)

    // 2. Get external data sources with their synced contact counts and valid mobile counts
    const dataSources = await sql`
      SELECT 
        ds.id,
        ds.name,
        ds.type,
        ds."authStatus",
        ds."lastSyncAt",
        ds."recordCount",
        COALESCE(
          (SELECT COUNT(*) FROM synced_contacts sc WHERE sc."dataSourceId" = ds.id::text),
          0
        ) as synced_count,
        COALESCE(
          (SELECT COUNT(*) FROM synced_contacts sc WHERE sc."dataSourceId" = ds.id::text AND sc.phone IS NOT NULL AND sc.phone != ''),
          0
        ) as mobile_count
      FROM external_data_sources ds
      WHERE ds."organizationId" = ${organizationId}
        AND ds."isActive" = true
      ORDER BY ds.name ASC
    `

    console.log("[v0] Data sources found:", dataSources?.length || 0, dataSources)

    // Transform manual groups to expected format
    const formattedManualGroups = (manualGroups || []).map((g: any) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      source: g.source || "MANUAL",
      sourceId: g.source_id,
      isActive: g.is_active,
      emailCount: Number(g.email_count) || 0,
      activeCount: Number(g.active_count) || 0,
      contactCount: Number(g.active_count) || Number(g.email_count) || 0,
      bouncedCount: Number(g.bounced_count) || 0,
      unsubscribedCount: Number(g.unsubscribed_count) || 0,
      lastSyncedAt: g.last_synced_at,
      syncStatus: g.sync_status || "completed",
      _count: { recipients: Number(g.email_count) || 0 },
    }))

    // Transform data sources to group format
    const dataSourceGroups = (dataSources || []).map((ds: any) => ({
      id: `ds-${ds.id}`,
      name: ds.name,
      description: `Contacts synced from ${ds.type || "REST API"}`,
      source: "SYNC",
      sourceId: ds.id,
      isActive: true,
      emailCount: Number(ds.synced_count) || Number(ds.recordCount) || 0,
      activeCount: Number(ds.synced_count) || Number(ds.recordCount) || 0,
      contactCount: Number(ds.mobile_count) || 0,
      bouncedCount: 0,
      unsubscribedCount: 0,
      lastSyncedAt: ds.lastSyncAt,
      syncStatus: ds.authStatus === "connected" ? "completed" : "pending",
      _count: { recipients: Number(ds.synced_count) || Number(ds.recordCount) || 0 },
    }))

    // Combine both types of groups
    const allGroups = [...formattedManualGroups, ...dataSourceGroups]

    return NextResponse.json({ groups: allGroups })
  } catch (error) {
    console.error("[v0] Newsletter groups GET error:", error)
    return NextResponse.json({ error: "Failed to fetch groups" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasAnyRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const body = await request.json()
    const { name, description, source } = body

    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    const sql = neon(process.env.DATABASE_URL)

    const groupResult = await sql`
      INSERT INTO newsletter_groups (
        organization_id, name, description, source, is_active,
        email_count, active_count, bounced_count, unsubscribed_count,
        last_synced_at, sync_status
      ) VALUES (
        ${tenant.id}::uuid, ${name.trim()}, ${description?.trim() || ""}, 
        ${source || "MANUAL"}, true, 0, 0, 0, 0, NOW(), 'completed'
      )
      RETURNING *
    `

    const group = groupResult[0]

    return NextResponse.json({
      group: {
        id: group.id,
        name: group.name,
        description: group.description,
        source: group.source,
        isActive: group.is_active,
        emailCount: 0,
        activeCount: 0,
        bouncedCount: 0,
        unsubscribedCount: 0,
        lastSyncedAt: group.last_synced_at,
        syncStatus: group.sync_status,
        _count: { recipients: 0 },
      },
    })
  } catch (error) {
    console.error("[v0] Create group error:", error)
    return NextResponse.json({ error: "Failed to create group" }, { status: 500 })
  }
}
