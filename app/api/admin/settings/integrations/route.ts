import { NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { saveZohoConfig } from "@/lib/zoho-crm"
import { decrypt, maskApiKey } from "@/lib/encryption"

export async function GET(request: NextRequest) {
  try {
    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id

    const rows = await sql`
      SELECT id, "connectionConfig", "oauthTokens", "syncConfig",
             "authStatus", "lastAuthAt", "isActive", "lastSyncAt",
             "lastSyncStatus", "lastSyncError"
      FROM external_data_sources
      WHERE "organizationId" = ${orgId} AND type = 'zoho_crm'
      LIMIT 1
    `

    if (rows.length === 0) {
      return NextResponse.json({
        configured: false,
        config: null,
        syncLogs: [],
      })
    }

    const row = rows[0]
    const conn = row.connectionConfig || {}
    const tokens = row.oauthTokens || {}
    const syncCfg = row.syncConfig || {}

    // Fetch recent sync logs
    const logs = await sql`
      SELECT id, description, "authStatus" as status, "connectionConfig" as details, "createdAt"
      FROM external_data_sources
      WHERE "organizationId" = ${orgId}
        AND type = 'zoho_crm_log'
      ORDER BY "createdAt" DESC
      LIMIT 20
    `

    return NextResponse.json({
      configured: true,
      config: {
        id: row.id,
        clientId: conn.clientId || "",
        clientSecretMasked: tokens.clientSecret ? maskApiKey(decrypt(tokens.clientSecret)) : "",
        refreshTokenMasked: tokens.refreshToken ? maskApiKey(decrypt(tokens.refreshToken)) : "",
        apiDomain: conn.apiDomain || "zoho.com",
        authStatus: row.authStatus || "pending",
        lastAuthAt: row.lastAuthAt,
        isActive: row.isActive ?? false,
        lastSyncAt: row.lastSyncAt,
        lastSyncStatus: row.lastSyncStatus,
        lastSyncError: row.lastSyncError,
        syncModules: {
          leads: syncCfg.leads !== false,
          deals: syncCfg.deals !== false,
          tasks: syncCfg.tasks !== false,
        },
      },
      syncLogs: logs.map((l: any) => ({
        id: l.id,
        description: l.description,
        status: l.status,
        details: l.details,
        createdAt: l.createdAt,
      })),
    })
  } catch (error) {
    console.error("Error fetching Zoho config:", error)
    return NextResponse.json({ error: "Failed to fetch integration settings" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id
    const body = await request.json()

    const { clientId, clientSecret, refreshToken, apiDomain, syncModules } = body

    if (!clientId || !clientSecret || !refreshToken) {
      return NextResponse.json(
        { error: "Client ID, Client Secret, and Refresh Token are required" },
        { status: 400 },
      )
    }

    const id = await saveZohoConfig(orgId, {
      clientId,
      clientSecret,
      refreshToken,
      apiDomain: apiDomain || "zoho.com",
      syncModules: syncModules || { leads: true, deals: true, tasks: true },
    })

    return NextResponse.json({ success: true, id })
  } catch (error) {
    console.error("Error saving Zoho config:", error)
    return NextResponse.json({ error: "Failed to save integration settings" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id
    const body = await request.json()

    // Update sync modules or isActive toggle
    if (body.syncModules !== undefined) {
      const syncConfig = JSON.stringify({
        enabled: true,
        leads: body.syncModules.leads ?? true,
        deals: body.syncModules.deals ?? true,
        tasks: body.syncModules.tasks ?? true,
      })
      await sql`
        UPDATE external_data_sources SET
          "syncConfig" = ${syncConfig}::jsonb,
          "updatedAt" = NOW()
        WHERE "organizationId" = ${orgId} AND type = 'zoho_crm'
      `
    }

    if (body.isActive !== undefined) {
      await sql`
        UPDATE external_data_sources SET
          "isActive" = ${body.isActive},
          "updatedAt" = NOW()
        WHERE "organizationId" = ${orgId} AND type = 'zoho_crm'
      `
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating Zoho config:", error)
    return NextResponse.json({ error: "Failed to update integration settings" }, { status: 500 })
  }
}
