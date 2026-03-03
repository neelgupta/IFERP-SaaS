/**
 * Single Domain API
 *
 * GET /api/domains/[id] - Get domain details
 * DELETE /api/domains/[id] - Remove a custom domain
 * PATCH /api/domains/[id] - Update domain (e.g., set as primary, change provider)
 */

import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { createSSLProvider, type SSLProviderType } from "@/lib/ssl"
import { getSessionAndTenant } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = tenant.id

    const domains = await sql`
      SELECT 
        id, domain, "baseDomain", verified, "verifiedAt", 
        "verificationToken", status, "sslStatus", "sslProvider",
        "isPrimary", "dnsRecords", "organizationId", "createdAt", "updatedAt"
      FROM "CustomDomain"
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (domains.length === 0) {
      return NextResponse.json({ error: "Domain not found" }, { status: 404 })
    }

    const domain = domains[0]
    const providerType = (domain.sslProvider as SSLProviderType) || "vercel"
    const provider = createSSLProvider(providerType)
    const dnsRecords = provider.getDNSRecords(domain.domain, domain.verificationToken)

    return NextResponse.json({
      ...domain,
      dnsRecords,
    })
  } catch (error: any) {
    console.error("[API] Error fetching domain:", error)
    return NextResponse.json({ error: "Failed to fetch domain" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    const organizationId = tenant.id

    // Find the domain first
    const domains = await sql`
      SELECT id, domain, "sslProvider", "verificationToken"
      FROM "CustomDomain"
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (domains.length === 0) {
      return NextResponse.json({ error: "Domain not found" }, { status: 404 })
    }

    const domain = domains[0]
    const providerType = (domain.sslProvider as SSLProviderType) || "vercel"
    const provider = createSSLProvider(providerType)

    // Try to remove from SSL provider (but don't fail if it errors)
    try {
      const removeResult = await provider.removeDomain(domain.domain)
      if (!removeResult.success) {
        console.warn(`[API] Failed to remove domain from provider: ${removeResult.error}`)
      }
    } catch (providerError: any) {
      console.warn(`[API] Provider error during domain removal: ${providerError.message}`)
    }

    // Delete from CustomDomain table
    await sql`
      DELETE FROM "CustomDomain"
      WHERE id = ${id} AND "organizationId" = ${organizationId}
    `

    // Also clear primaryDomain from Organization if it matches
    await sql`
      UPDATE "Organization"
      SET "primaryDomain" = NULL, "domainVerified" = false, "updatedAt" = NOW()
      WHERE id = ${organizationId} AND "primaryDomain" = ${domain.domain}
    `

    return NextResponse.json({
      success: true,
      message: "Domain removed successfully",
      deletedDomain: domain.domain,
    })
  } catch (error: any) {
    console.error("[API] Error deleting domain:", error)
    return NextResponse.json({ error: "Failed to delete domain" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    const organizationId = tenant.id
    const body = await request.json()

    // Find the domain first
    const domains = await sql`
      SELECT id, domain, "sslProvider", "verificationToken"
      FROM "CustomDomain"
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (domains.length === 0) {
      return NextResponse.json({ error: "Domain not found" }, { status: 404 })
    }

    const domain = domains[0]

    // If setting as primary, unset other primary domains
    if (body.isPrimary) {
      await sql`
        UPDATE "CustomDomain"
        SET "isPrimary" = false, "updatedAt" = NOW()
        WHERE "organizationId" = ${organizationId} AND "isPrimary" = true
      `
    }

    // Build update based on what's provided
    let updatedDomain

    if (body.sslProvider && ["vercel", "cloudflare", "manual"].includes(body.sslProvider)) {
      // Get new DNS records from the new provider
      const newProvider = createSSLProvider(body.sslProvider)
      const dnsRecords = newProvider.getDNSRecords(domain.domain, domain.verificationToken)
      const dnsRecordsJson = JSON.stringify(dnsRecords)

      updatedDomain = await sql`
        UPDATE "CustomDomain"
        SET 
          "sslProvider" = ${body.sslProvider},
          "dnsRecords" = ${dnsRecordsJson}::jsonb,
          verified = false,
          "verifiedAt" = NULL,
          status = 'PENDING',
          "sslStatus" = 'PENDING',
          "isPrimary" = COALESCE(${body.isPrimary ?? null}::boolean, "isPrimary"),
          "updatedAt" = NOW()
        WHERE id = ${id}
        RETURNING *
      `
    } else if (body.isPrimary !== undefined) {
      updatedDomain = await sql`
        UPDATE "CustomDomain"
        SET 
          "isPrimary" = ${body.isPrimary},
          "updatedAt" = NOW()
        WHERE id = ${id}
        RETURNING *
      `
    } else {
      updatedDomain = domains
    }

    return NextResponse.json(updatedDomain[0])
  } catch (error: any) {
    console.error("[API] Error updating domain:", error)
    return NextResponse.json({ error: "Failed to update domain" }, { status: 500 })
  }
}
