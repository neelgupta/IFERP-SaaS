import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId) {
      return NextResponse.json({
        sources: [],
        total: 0,
      })
    }

    const sources = await sql`
      SELECT 
        id,
        name,
        type,
        description,
        "connectionConfig",
        "authType",
        "authStatus",
        "mappingConfig",
        "syncConfig",
        "lastSyncAt",
        "lastSyncStatus",
        "recordCount",
        "isActive",
        "createdAt"
      FROM external_data_sources
      WHERE "organizationId" = ${organizationId}
      ORDER BY name ASC
    `

    console.log("[v0] Data sources GET - Found sources:", sources?.length, "for organizationId:", organizationId)

    const segments = await sql`
      SELECT 
        id,
        "dataSourceId",
        name,
        description,
        "filterConfig",
        "recordCount",
        "isActive"
      FROM data_source_segments
      WHERE "organizationId" = ${organizationId}
      AND "isActive" = true
      ORDER BY name ASC
    `

    const sourceSegments: Record<string, typeof segments> = {}
    for (const segment of segments) {
      if (!sourceSegments[segment.dataSourceId]) {
        sourceSegments[segment.dataSourceId] = []
      }
      sourceSegments[segment.dataSourceId].push(segment)
    }

    const syncIntervalDisplay: Record<string, string> = {
      "15": "15 minutes",
      "60": "1 hour",
      "360": "6 hours",
      "1440": "Daily",
    }

    const sourcesWithSegments = (sources || []).map((source) => {
      const connectionConfig = source.connectionConfig || {}
      const syncConfig = source.syncConfig || {}
      const mappingConfig = source.mappingConfig || {}

      return {
        ...source,
        // Map recordCount to recordsCount for frontend compatibility
        recordsCount: source.recordCount || 0,
        // Flatten connectionConfig fields
        endpoint: connectionConfig.endpoint || connectionConfig.apiUrl || "",
        rawApiKey: connectionConfig.apiKey || "",
        rawAuthType: connectionConfig.authType || source.authType || "api_key",
        rawHeaders: connectionConfig.headers || {},
        // Flatten syncConfig fields
        syncInterval: syncIntervalDisplay[syncConfig.interval] || syncConfig.interval || "1 hour",
        syncEnabled: syncConfig.enabled !== false,
        // Flatten mappingConfig for editing
        rawFieldMappings: mappingConfig,
        // Calculate field mappings count
        fieldMappingsCount: Object.keys(mappingConfig).length,
        // Add segments
        segments: (sourceSegments[source.id] || []).map((seg) => ({
          ...seg,
          conditions: seg.filterConfig || [],
        })),
        isInternal: source.type === "INTERNAL",
      }
    })

    return NextResponse.json({
      sources: sourcesWithSegments,
      total: sourcesWithSegments.length,
    })
  } catch (error) {
    console.error("[v0] Fetch data sources error:", error)
    return NextResponse.json({
      sources: [],
      total: 0,
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { name, endpoint, apiKey, authType, headers, syncInterval, fieldMappings, segments } = body

    if (!name || !endpoint) {
      return NextResponse.json({ error: "Name and endpoint are required" }, { status: 400 })
    }

    const connectionConfig = {
      endpoint,
      apiUrl: endpoint,
      authType: authType || "api_key",
      apiKey: apiKey,
      headers: headers ? (typeof headers === "string" ? JSON.parse(headers) : headers) : {},
    }

    const mappingConfig =
      fieldMappings?.reduce((acc: Record<string, string>, m: { externalField: string; internalField: string }) => {
        acc[m.externalField] = m.internalField
        return acc
      }, {}) || {}

    const syncConfig = {
      enabled: true,
      interval: syncInterval || "60",
      syncType: "incremental",
    }

    const result = await sql`
      INSERT INTO external_data_sources (
        "organizationId", name, type, description, "connectionConfig", 
        "authType", "authStatus", "mappingConfig", "syncConfig", "isActive"
      ) VALUES (
        ${organizationId}, ${name}, 'REST_API', ${body.description || null}, ${JSON.stringify(connectionConfig)},
        ${authType || "api_key"}, 'connected', ${JSON.stringify(mappingConfig)}, ${JSON.stringify(syncConfig)}, true
      )
      RETURNING *
    `

    const source = result[0]

    if (segments && segments.length > 0 && source) {
      for (const seg of segments) {
        await sql`
          INSERT INTO data_source_segments (
            "organizationId", "dataSourceId", name, description, "filterConfig", "isActive"
          ) VALUES (
            ${organizationId}, ${source.id}, ${seg.name}, ${seg.description || ""}, ${JSON.stringify(seg.conditions || [])}, true
          )
        `
      }
    }

    return NextResponse.json({ source, success: true })
  } catch (error) {
    console.error("[v0] POST data source error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { id, name, endpoint, apiKey, authType, headers, syncInterval, fieldMappings, segments } = body

    if (!id || !name || !endpoint) {
      return NextResponse.json({ error: "ID, name and endpoint are required" }, { status: 400 })
    }

    const connectionConfig = {
      endpoint,
      apiUrl: endpoint,
      authType: authType || "api_key",
      apiKey: apiKey,
      headers: headers ? (typeof headers === "string" ? JSON.parse(headers) : headers) : {},
    }

    const mappingConfig =
      fieldMappings?.reduce((acc: Record<string, string>, m: { externalField: string; internalField: string }) => {
        acc[m.externalField] = m.internalField
        return acc
      }, {}) || {}

    const syncConfig = {
      enabled: true,
      interval: syncInterval || "60",
      syncType: "incremental",
    }

    const result = await sql`
      UPDATE external_data_sources
      SET name = ${name},
          "connectionConfig" = ${JSON.stringify(connectionConfig)},
          "mappingConfig" = ${JSON.stringify(mappingConfig)},
          "syncConfig" = ${JSON.stringify(syncConfig)},
          "updatedAt" = NOW()
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      RETURNING *
    `

    if (segments !== undefined) {
      await sql`DELETE FROM data_source_segments WHERE "dataSourceId" = ${id} AND "organizationId" = ${organizationId}`

      if (segments && segments.length > 0) {
        for (const seg of segments) {
          await sql`
            INSERT INTO data_source_segments (
              "organizationId", "dataSourceId", name, description, "filterConfig", "isActive"
            ) VALUES (
              ${organizationId}, ${id}, ${seg.name}, ${seg.description || ""}, ${JSON.stringify(seg.conditions || [])}, true
            )
          `
        }
      }
    }

    return NextResponse.json({ source: result[0], success: true })
  } catch (error) {
    console.error("[v0] PUT data source error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Source ID is required" }, { status: 400 })
    }

    const { session, organizationId } = await getSessionAndTenant(request)

    if (!session || !organizationId || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await sql`DELETE FROM data_source_segments WHERE "dataSourceId" = ${id} AND "organizationId" = ${organizationId}`
    await sql`DELETE FROM external_data_sources WHERE id = ${id} AND "organizationId" = ${organizationId}`

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] DELETE data source error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
