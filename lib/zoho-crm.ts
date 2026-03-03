/**
 * Zoho CRM API v8 client library
 * Handles OAuth 2.0 token management and CRUD operations for Leads, Deals, and Tasks
 */

import { sql } from "@/lib/db"
import { encrypt, decrypt } from "@/lib/encryption"

// Zoho API region domains
const ZOHO_DOMAINS: Record<string, { api: string; accounts: string }> = {
  "zoho.com": { api: "https://www.zohoapis.com", accounts: "https://accounts.zoho.com" },
  "zoho.in": { api: "https://www.zohoapis.in", accounts: "https://accounts.zoho.in" },
  "zoho.eu": { api: "https://www.zohoapis.eu", accounts: "https://accounts.zoho.eu" },
  "zoho.com.au": { api: "https://www.zohoapis.com.au", accounts: "https://accounts.zoho.com.au" },
}

export interface ZohoConfig {
  id: string
  clientId: string
  clientSecret: string
  refreshToken: string
  accessToken: string | null
  accessTokenExpiresAt: string | null
  apiDomain: string // e.g. "zoho.com"
  isActive: boolean
  syncModules: { leads: boolean; deals: boolean; tasks: boolean }
}

// ---------- Config Helpers ----------

export async function getZohoConfig(organizationId: string): Promise<ZohoConfig | null> {
  const rows = await sql`
    SELECT id, "connectionConfig", "oauthTokens", "isActive", "syncConfig"
    FROM external_data_sources
    WHERE "organizationId" = ${organizationId}
      AND type = 'zoho_crm'
    LIMIT 1
  `
  if (rows.length === 0) return null

  const row = rows[0]
  const conn = row.connectionConfig || {}
  const tokens = row.oauthTokens || {}
  const syncCfg = row.syncConfig || {}

  return {
    id: row.id,
    clientId: conn.clientId || "",
    clientSecret: tokens.clientSecret ? decrypt(tokens.clientSecret) : "",
    refreshToken: tokens.refreshToken ? decrypt(tokens.refreshToken) : "",
    accessToken: tokens.accessToken || null,
    accessTokenExpiresAt: tokens.accessTokenExpiresAt || null,
    apiDomain: conn.apiDomain || "zoho.com",
    isActive: row.isActive ?? false,
    syncModules: {
      leads: syncCfg.leads !== false,
      deals: syncCfg.deals !== false,
      tasks: syncCfg.tasks !== false,
    },
  }
}

export async function saveZohoConfig(
  organizationId: string,
  config: {
    clientId: string
    clientSecret: string
    refreshToken: string
    apiDomain: string
    syncModules?: { leads: boolean; deals: boolean; tasks: boolean }
  },
): Promise<string> {
  const connectionConfig = JSON.stringify({
    clientId: config.clientId,
    apiDomain: config.apiDomain,
  })

  const oauthTokens = JSON.stringify({
    clientSecret: encrypt(config.clientSecret),
    refreshToken: encrypt(config.refreshToken),
    accessToken: null,
    accessTokenExpiresAt: null,
  })

  const syncConfig = JSON.stringify({
    enabled: true,
    leads: config.syncModules?.leads ?? true,
    deals: config.syncModules?.deals ?? true,
    tasks: config.syncModules?.tasks ?? true,
  })

  // Check if entry exists
  const existing = await sql`
    SELECT id FROM external_data_sources
    WHERE "organizationId" = ${organizationId} AND type = 'zoho_crm'
    LIMIT 1
  `

  if (existing.length > 0) {
    await sql`
      UPDATE external_data_sources SET
        "connectionConfig" = ${connectionConfig}::jsonb,
        "oauthTokens" = ${oauthTokens}::jsonb,
        "syncConfig" = ${syncConfig}::jsonb,
        "authType" = 'oauth2',
        "authStatus" = 'pending',
        "isActive" = true,
        "updatedAt" = NOW()
      WHERE id = ${existing[0].id}
    `
    return existing[0].id
  }

  const result = await sql`
    INSERT INTO external_data_sources (
      "organizationId", name, type, description,
      "connectionConfig", "oauthTokens", "syncConfig",
      "authType", "authStatus", "isActive"
    ) VALUES (
      ${organizationId}, 'Zoho CRM', 'zoho_crm', 'Zoho CRM integration for syncing leads, deals and tasks',
      ${connectionConfig}::jsonb, ${oauthTokens}::jsonb, ${syncConfig}::jsonb,
      'oauth2', 'pending', true
    ) RETURNING id
  `
  return result[0].id
}

// ---------- OAuth Token Management ----------

async function refreshAccessToken(config: ZohoConfig): Promise<string> {
  const domain = ZOHO_DOMAINS[config.apiDomain] || ZOHO_DOMAINS["zoho.com"]

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
  })

  const res = await fetch(`${domain.accounts}/oauth/v2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Zoho token refresh failed (${res.status}): ${text}`)
  }

  const data = await res.json()
  if (data.error) {
    throw new Error(`Zoho OAuth error: ${data.error}`)
  }

  const accessToken = data.access_token
  const expiresAt = new Date(Date.now() + (data.expires_in || 3600) * 1000).toISOString()

  // Store updated access token in DB
  await sql`
    UPDATE external_data_sources SET
      "oauthTokens" = jsonb_set(
        jsonb_set("oauthTokens", '{accessToken}', ${JSON.stringify(accessToken)}::jsonb),
        '{accessTokenExpiresAt}', ${JSON.stringify(expiresAt)}::jsonb
      ),
      "authStatus" = 'connected',
      "lastAuthAt" = NOW(),
      "updatedAt" = NOW()
    WHERE id = ${config.id}
  `

  return accessToken
}

async function getValidAccessToken(config: ZohoConfig): Promise<string> {
  // Check if current token is still valid (with 5-min buffer)
  if (config.accessToken && config.accessTokenExpiresAt) {
    const expiresAt = new Date(config.accessTokenExpiresAt).getTime()
    if (Date.now() < expiresAt - 5 * 60 * 1000) {
      return config.accessToken
    }
  }
  return refreshAccessToken(config)
}

// ---------- API Helpers ----------

async function zohoRequest(
  config: ZohoConfig,
  method: string,
  path: string,
  body?: Record<string, any>,
): Promise<any> {
  const token = await getValidAccessToken(config)
  const domain = ZOHO_DOMAINS[config.apiDomain] || ZOHO_DOMAINS["zoho.com"]
  const url = `${domain.api}${path}`

  const headers: Record<string, string> = {
    Authorization: `Zoho-oauthtoken ${token}`,
    "Content-Type": "application/json",
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401) {
    // Token expired mid-request, refresh and retry once
    const newToken = await refreshAccessToken(config)
    headers.Authorization = `Zoho-oauthtoken ${newToken}`
    const retryRes = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
    return retryRes.json()
  }

  return res.json()
}

// ---------- CRM Operations ----------

export async function testConnection(organizationId: string): Promise<{
  success: boolean
  orgName?: string
  error?: string
}> {
  try {
    const config = await getZohoConfig(organizationId)
    if (!config) return { success: false, error: "Zoho CRM not configured" }

    const token = await getValidAccessToken(config)
    const domain = ZOHO_DOMAINS[config.apiDomain] || ZOHO_DOMAINS["zoho.com"]

    const res = await fetch(`${domain.api}/crm/v8/org`, {
      headers: { Authorization: `Zoho-oauthtoken ${token}` },
    })

    if (!res.ok) {
      const text = await res.text()
      // Update auth status to failed
      await sql`
        UPDATE external_data_sources SET
          "authStatus" = 'failed',
          "lastSyncError" = ${`Connection test failed: ${text}`},
          "updatedAt" = NOW()
        WHERE id = ${config.id}
      `
      return { success: false, error: `API returned ${res.status}: ${text}` }
    }

    const data = await res.json()
    const orgName = data.org?.[0]?.company_name || "Connected"

    // Update auth status to connected
    await sql`
      UPDATE external_data_sources SET
        "authStatus" = 'connected',
        "lastSyncError" = NULL,
        "updatedAt" = NOW()
      WHERE id = ${config.id}
    `

    return { success: true, orgName }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function upsertLead(
  config: ZohoConfig,
  userData: {
    email: string
    firstName: string
    lastName: string
    phone?: string
    country?: string
    company?: string
    source?: string
  },
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const result = await zohoRequest(config, "POST", "/crm/v8/Leads/upsert", {
      data: [
        {
          Email: userData.email,
          First_Name: userData.firstName,
          Last_Name: userData.lastName || userData.firstName,
          Phone: userData.phone || "",
          Country: userData.country || "",
          Company: userData.company || "Individual",
          Lead_Source: userData.source || "Conference Platform",
        },
      ],
      duplicate_check_fields: ["Email"],
    })

    if (result.data?.[0]?.status === "success") {
      return { success: true, id: result.data[0].details?.id }
    }

    return {
      success: false,
      error: result.data?.[0]?.message || result.message || "Upsert failed",
    }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function upsertDeal(
  config: ZohoConfig,
  dealData: {
    dealName: string
    stage: string
    amount?: number
    currency?: string
    contactEmail?: string
    conferenceName?: string
    type?: string // "Paper Submission" | "Conference Registration"
    closingDate?: string
    description?: string
  },
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const data: Record<string, any> = {
      Deal_Name: dealData.dealName,
      Stage: dealData.stage,
      Type: dealData.type || "Conference Registration",
      Description: dealData.description || "",
    }

    if (dealData.amount) data.Amount = dealData.amount
    if (dealData.currency) data.Currency = dealData.currency
    if (dealData.conferenceName) data.Campaign_Source = dealData.conferenceName
    if (dealData.closingDate) data.Closing_Date = dealData.closingDate

    const result = await zohoRequest(config, "POST", "/crm/v8/Deals/upsert", {
      data: [data],
      duplicate_check_fields: ["Deal_Name"],
    })

    if (result.data?.[0]?.status === "success") {
      return { success: true, id: result.data[0].details?.id }
    }

    return {
      success: false,
      error: result.data?.[0]?.message || result.message || "Upsert failed",
    }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export async function createTask(
  config: ZohoConfig,
  taskData: {
    subject: string
    description?: string
    dueDate?: string
    priority?: string
    status?: string
    relatedDealId?: string
  },
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const data: Record<string, any> = {
      Subject: taskData.subject,
      Description: taskData.description || "",
      Due_Date: taskData.dueDate || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      Priority: taskData.priority || "High",
      Status: taskData.status || "Not Started",
    }

    if (taskData.relatedDealId) {
      data.What_Id = { id: taskData.relatedDealId }
      data["$se_module"] = "Deals"
    }

    const result = await zohoRequest(config, "POST", "/crm/v8/Tasks", {
      data: [data],
    })

    if (result.data?.[0]?.status === "success") {
      return { success: true, id: result.data[0].details?.id }
    }

    return {
      success: false,
      error: result.data?.[0]?.message || result.message || "Task creation failed",
    }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}
