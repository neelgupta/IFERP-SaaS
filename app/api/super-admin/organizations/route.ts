import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Fetch organizations with counts
    const organizations = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."subdomain",
        o."primaryDomain",
        o."status",
        o."subscriptionPlan",
        o."trialEndsAt",
        o."subscriptionEndsAt",
        o."createdAt",
        o."updatedAt",
        (SELECT COUNT(*) FROM "User" u WHERE u."organizationId" = o."id") as "userCount",
        (SELECT COUNT(*) FROM "Conference" c WHERE c."organizationId" = o."id") as "conferenceCount",
        (SELECT COUNT(*) FROM "Submission" s WHERE s."organizationId" = o."id") as "submissionCount"
      FROM "Organization" o
      ORDER BY o."createdAt" DESC
    `

    // Transform to expected format
    const transformedOrgs = organizations.map((org: any) => ({
      id: org.id,
      name: org.name,
      brandName: org.brandName || org.name,
      subdomain: org.subdomain,
      primaryDomain: org.primaryDomain,
      status: org.status,
      subscriptionPlan: org.subscriptionPlan,
      trialEndsAt: org.trialEndsAt,
      subscriptionEndsAt: org.subscriptionEndsAt,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
      _count: {
        users: Number.parseInt(org.userCount) || 0,
        conferences: Number.parseInt(org.conferenceCount) || 0,
        submissions: Number.parseInt(org.submissionCount) || 0,
      },
    }))

    return NextResponse.json({ organizations: transformedOrgs })
  } catch (error) {
    console.error("[v0] Failed to fetch organizations:", error)
    return NextResponse.json({ organizations: [], error: "Failed to fetch organizations" }, { status: 500 })
  }
}
