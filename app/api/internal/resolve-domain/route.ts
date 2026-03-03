import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"

// Internal API for middleware to resolve custom domains
// This runs in Node.js runtime (not Edge) so direct SQL works
export async function GET(request: NextRequest) {
  // Only allow internal requests from middleware
  const isInternal = request.headers.get("x-internal-request") === "true"
  if (!isInternal) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const domain = searchParams.get("domain")
  const subdomain = searchParams.get("subdomain")

  console.log("[v0] resolve-domain: domain =", domain, "subdomain =", subdomain)

  const DEMO_MODE = process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL

  if (DEMO_MODE) {
    console.log("[v0] resolve-domain: DEMO_MODE active, returning not found")
    return NextResponse.json({
      found: false,
      verified: false,
      primaryDomain: null,
    })
  }

  try {
    // If domain is provided, look up custom domain
    if (domain) {
      const customDomains = await sql`
        SELECT 
          cd."organizationId",
          cd.verified,
          cd.status,
          o.id as "orgId",
          o.slug as "orgSlug",
          o.name as "orgName"
        FROM "CustomDomain" cd
        JOIN "Organization" o ON o.id = cd."organizationId"
        WHERE cd.domain = ${domain}
        LIMIT 1
      `

      if (customDomains.length > 0) {
        const customDomain = customDomains[0]
        if (customDomain.verified && customDomain.status === "ACTIVE") {
          return NextResponse.json({
            found: true,
            verified: true,
            organizationId: customDomain.organizationId,
            organizationSlug: customDomain.orgSlug,
            organizationName: customDomain.orgName,
          })
        }

        return NextResponse.json({
          found: true,
          verified: false,
        })
      }

      return NextResponse.json({
        found: false,
        verified: false,
      })
    }

    if (subdomain) {
      console.log("[v0] resolve-domain: Querying for subdomain =", subdomain)
      const orgs = await sql`
        SELECT id, slug, name, subdomain
        FROM "Organization"
        WHERE subdomain = ${subdomain}
        LIMIT 1
      `
      console.log("[v0] resolve-domain: Orgs found =", orgs.length, orgs.length > 0 ? orgs[0] : null)

      if (orgs.length > 0) {
        const org = orgs[0]

        // Check for primary custom domain
        const primaryDomains = await sql`
          SELECT domain 
          FROM "CustomDomain"
          WHERE "organizationId" = ${org.id}
            AND "isPrimary" = true
            AND verified = true
            AND status = 'ACTIVE'
          LIMIT 1
        `

        console.log("[v0] resolve-domain: Returning organizationId =", org.id)
        return NextResponse.json({
          found: true,
          organizationId: org.id,
          organizationSlug: org.slug,
          organizationName: org.name,
          // Primary domain for redirect (if exists)
          primaryDomain: primaryDomains.length > 0 ? primaryDomains[0].domain : null,
        })
      }

      console.log("[v0] resolve-domain: No organization found for subdomain =", subdomain)
      return NextResponse.json({
        found: false,
        primaryDomain: null,
      })
    }

    return NextResponse.json({ error: "Missing domain or subdomain parameter" }, { status: 400 })
  } catch (error) {
    console.error("[v0] resolve-domain: Error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
