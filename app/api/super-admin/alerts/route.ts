import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Get organizations with trial ending soon (within 7 days)
    const trialEndingOrgs = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."trialEndsAt",
        'TRIAL_ENDING' as "alertType",
        'WARNING' as "severity"
      FROM "Organization" o
      WHERE o."status" = 'TRIAL'
        AND o."trialEndsAt" IS NOT NULL
        AND o."trialEndsAt" <= NOW() + INTERVAL '7 days'
        AND o."trialEndsAt" > NOW()
      ORDER BY o."trialEndsAt" ASC
    `

    // Get organizations with expired trials
    const expiredTrialOrgs = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."trialEndsAt",
        'TRIAL_EXPIRED' as "alertType",
        'CRITICAL' as "severity"
      FROM "Organization" o
      WHERE o."status" = 'TRIAL'
        AND o."trialEndsAt" IS NOT NULL
        AND o."trialEndsAt" <= NOW()
      ORDER BY o."trialEndsAt" DESC
      LIMIT 10
    `

    // Get recently suspended organizations
    const suspendedOrgs = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."updatedAt",
        'ORG_SUSPENDED' as "alertType",
        'INFO' as "severity"
      FROM "Organization" o
      WHERE o."status" = 'SUSPENDED'
        AND o."updatedAt" >= NOW() - INTERVAL '30 days'
      ORDER BY o."updatedAt" DESC
      LIMIT 10
    `

    // Transform to alerts format
    const alerts = [
      ...trialEndingOrgs.map((org: any, i: number) => {
        const daysLeft = Math.ceil((new Date(org.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        return {
          id: `trial-ending-${org.id}`,
          organizationId: org.id,
          organizationName: org.brandName || org.name,
          alertType: org.alertType,
          severity: org.severity,
          message: `Trial period ending in ${daysLeft} day${daysLeft > 1 ? "s" : ""}`,
          currentValue: daysLeft,
          isResolved: false,
          createdAt: org.trialEndsAt,
        }
      }),
      ...expiredTrialOrgs.map((org: any) => ({
        id: `trial-expired-${org.id}`,
        organizationId: org.id,
        organizationName: org.brandName || org.name,
        alertType: org.alertType,
        severity: org.severity,
        message: `Trial period has expired`,
        isResolved: false,
        createdAt: org.trialEndsAt,
      })),
      ...suspendedOrgs.map((org: any) => ({
        id: `suspended-${org.id}`,
        organizationId: org.id,
        organizationName: org.brandName || org.name,
        alertType: org.alertType,
        severity: org.severity,
        message: `Organization has been suspended`,
        isResolved: false,
        createdAt: org.updatedAt,
      })),
    ]

    return NextResponse.json({ alerts })
  } catch (error) {
    console.error("[v0] Failed to fetch alerts:", error)
    return NextResponse.json({ alerts: [] }, { status: 500 })
  }
}
