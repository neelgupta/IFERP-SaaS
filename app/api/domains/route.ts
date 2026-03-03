/**
 * Custom Domains API
 *
 * POST /api/domains - Add a new custom domain
 * GET /api/domains - List all custom domains for the organization
 * DELETE /api/domains - Remove a custom domain
 */

import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { generateVerificationToken, parseDomain, CNAME_TARGET } from "@/lib/domain-verification"
import { getSSLProvider, createSSLProvider, getAvailableProviders, type SSLProviderType } from "@/lib/ssl"
import { getSessionAndTenant } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    let session, tenant
    try {
      const context = await getSessionAndTenant(request)
      session = context.session
      tenant = context.tenant
    } catch (authError: any) {
      console.error("[API] Auth error:", authError.message)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = tenant.id
    const provider = getSSLProvider()
    const availableProviders = getAvailableProviders()

    // Query database for domains
    const domains = await sql`
      SELECT 
        id,
        domain,
        "baseDomain",
        verified,
        "verifiedAt",
        "verificationToken",
        status,
        "sslStatus",
        "sslProvider",
        "isApexDomain",
        "isPrimary",
        "dnsRecords",
        "organizationId",
        "createdAt",
        "updatedAt"
      FROM "CustomDomain"
      WHERE "organizationId" = ${organizationId}
      ORDER BY "createdAt" DESC
    `

    return NextResponse.json({
      domains,
      platformConfig: {
        cnameTarget: CNAME_TARGET,
        platformDomain: process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "iferp.ai",
        currentProvider: provider.name,
        providerConfigured: provider.isConfigured(),
        availableProviders,
      },
    })
  } catch (error: any) {
    console.error("[API] Error fetching domains:", error)
    return NextResponse.json({ error: "Failed to fetch domains" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    const organizationId = tenant.id

    const body = await request.json()
    const { domain, sslProvider: requestedProvider } = body

    if (!domain || typeof domain !== "string") {
      return NextResponse.json({ error: "Domain is required" }, { status: 400 })
    }

    // Validate domain format
    const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/
    if (!domainRegex.test(domain)) {
      return NextResponse.json({ error: "Invalid domain format" }, { status: 400 })
    }

    // Parse domain
    const { isApexDomain, subdomain, baseDomain } = parseDomain(domain)

    // Generate verification token
    const verificationToken = generateVerificationToken(domain, organizationId)

    const providerType: SSLProviderType = requestedProvider || undefined
    const provider = createSSLProvider(providerType)

    console.log(`[API] Using SSL provider: ${provider.name}, configured: ${provider.isConfigured()}`)

    // Check if domain already exists
    const existingDomain = await sql`
      SELECT id FROM "CustomDomain" WHERE domain = ${domain} LIMIT 1
    `

    if (existingDomain.length > 0) {
      return NextResponse.json({ error: "Domain already registered" }, { status: 409 })
    }

    let addResult = {
      success: false,
      dnsRecords: [] as any[],
      providerDomainId: null as string | null,
      error: null as string | null,
    }

    if (provider.isConfigured()) {
      try {
        console.log(`[API] Adding domain ${domain} to ${provider.name} provider...`)
        addResult = await provider.addDomain(domain, organizationId, verificationToken)
        console.log(`[API] Provider result:`, addResult)

        if (!addResult.success && addResult.error) {
          console.warn(`[API] Provider warning: ${addResult.error}`)
        }
      } catch (providerError: any) {
        console.error(`[API] Provider error: ${providerError.message}`)
        addResult.error = providerError.message
      }
    } else {
      console.log(`[API] Provider ${provider.name} not configured, skipping automatic domain addition`)
    }

    // Generate unique ID
    const id = `domain_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Create DNS records JSON - use provider records if available, otherwise generate defaults
    const dnsRecordsJson =
      addResult.dnsRecords?.length > 0
        ? JSON.stringify(addResult.dnsRecords)
        : JSON.stringify([
            {
              type: "TXT",
              name: `_verification.${subdomain || domain.split(".")[0]}`,
              value: verificationToken,
              ttl: 3600,
              priority: 0,
              required: true,
              description: "Verifies domain ownership. Add this record exactly as shown.",
            },
            {
              type: isApexDomain ? "A" : "CNAME",
              name: isApexDomain ? "@" : subdomain || domain.split(".")[0],
              value: CNAME_TARGET,
              ttl: 3600,
              priority: 1,
              required: true,
              description: `Points your ${isApexDomain ? "apex domain" : "subdomain"} to the platform via Vercel`,
            },
          ])

    // Insert into database
    const newDomain = await sql`
      INSERT INTO "CustomDomain" (
        id,
        "organizationId",
        domain,
        "baseDomain",
        "verificationToken",
        verified,
        status,
        "sslStatus",
        "sslProvider",
        "isApexDomain",
        "isPrimary",
        "dnsRecords",
        "createdAt",
        "updatedAt"
      ) VALUES (
        ${id},
        ${organizationId},
        ${domain},
        ${baseDomain},
        ${verificationToken},
        false,
        'PENDING',
        'PENDING',
        ${requestedProvider},
        ${isApexDomain},
        true,
        ${dnsRecordsJson}::jsonb,
        NOW(),
        NOW()
      )
      RETURNING *
    `

    return NextResponse.json(
      {
        ...newDomain[0],
        dnsRecords: JSON.parse(dnsRecordsJson),
        isApexDomain,
        subdomain,
        providerResult: {
          provider: provider.name,
          configured: provider.isConfigured(),
          success: addResult.success,
          addedToVercel: addResult.success && provider.name === "vercel",
          error: addResult.error,
        },
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("[API] Error creating domain:", error)
    return NextResponse.json({ error: error.message || "Failed to create domain" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    const organizationId = tenant.id

    const body = await request.json()
    const { domainId, domain } = body

    if (!domainId && !domain) {
      return NextResponse.json({ error: "Domain ID or domain name is required" }, { status: 400 })
    }

    // Delete the domain - must belong to the organization
    let result
    if (domainId) {
      result = await sql`
        DELETE FROM "CustomDomain" 
        WHERE id = ${domainId} AND "organizationId" = ${organizationId}
        RETURNING id, domain
      `
    } else {
      result = await sql`
        DELETE FROM "CustomDomain" 
        WHERE domain = ${domain} AND "organizationId" = ${organizationId}
        RETURNING id, domain
      `
    }

    if (result.length === 0) {
      return NextResponse.json({ error: "Domain not found or not owned by this organization" }, { status: 404 })
    }

    // Also clear primaryDomain from Organization if it matches
    await sql`
      UPDATE "Organization"
      SET "primaryDomain" = NULL, "domainVerified" = false, "updatedAt" = NOW()
      WHERE id = ${organizationId} AND "primaryDomain" = ${result[0].domain}
    `

    return NextResponse.json({
      success: true,
      message: "Domain removed successfully",
      deletedDomain: result[0].domain,
    })
  } catch (error: any) {
    console.error("[API] Error deleting domain:", error)
    return NextResponse.json({ error: error.message || "Failed to delete domain" }, { status: 500 })
  }
}
