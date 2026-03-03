import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    const domains = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."subdomain",
        o."primaryDomain",
        o."subscriptionPlan",
        o."status",
        o."createdAt",
        CASE 
          WHEN o."primaryDomain" IS NOT NULL THEN true 
          ELSE false 
        END as "hasCustomDomain"
      FROM "Organization" o
      ORDER BY o."createdAt" DESC
    `

    const transformedDomains = domains.map((d: any) => ({
      id: d.id,
      organizationId: d.id,
      organizationName: d.brandName || d.name,
      subdomain: d.subdomain,
      customDomain: d.primaryDomain,
      verified: d.primaryDomain ? true : false, // Assume verified if domain exists
      plan: d.subscriptionPlan,
      sslStatus: d.primaryDomain ? "active" : null,
      status: d.status,
      createdAt: d.createdAt,
    }))

    return NextResponse.json({ domains: transformedDomains })
  } catch (error) {
    console.error("[v0] Failed to fetch domains:", error)
    return NextResponse.json({ domains: [] }, { status: 500 })
  }
}
