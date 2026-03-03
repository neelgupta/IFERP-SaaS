import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Organization stats
    const orgStats = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE "status" = 'ACTIVE') as active,
        COUNT(*) FILTER (WHERE "status" = 'TRIAL') as trial,
        COUNT(*) FILTER (WHERE "status" = 'SUSPENDED') as suspended
      FROM "Organization"
    `

    // Plan distribution
    const planDistribution = await sql`
      SELECT 
        "subscriptionPlan" as "planName",
        COUNT(*) as count
      FROM "Organization"
      GROUP BY "subscriptionPlan"
    `

    const totalOrgs = Number.parseInt(orgStats[0]?.total) || 0
    const planData = planDistribution.map((p: any) => ({
      planName: p.planName,
      count: Number.parseInt(p.count),
      percentage: totalOrgs > 0 ? Math.round((Number.parseInt(p.count) / totalOrgs) * 100) : 0,
    }))

    // Module adoption (from ModuleSubscription if exists)
    let moduleAdoption: any[] = []
    try {
      const modules = await sql`
        SELECT 
          "moduleName",
          COUNT(*) as subscriptions
        FROM "ModuleSubscription"
        WHERE "isEnabled" = true
        GROUP BY "moduleName"
      `
      const totalModuleSubs = modules.reduce((sum: number, m: any) => sum + Number.parseInt(m.subscriptions), 0)
      moduleAdoption = modules.map((m: any) => ({
        moduleName: m.moduleName,
        subscriptions: Number.parseInt(m.subscriptions),
        percentage: totalModuleSubs > 0 ? Math.round((Number.parseInt(m.subscriptions) / totalModuleSubs) * 100) : 0,
      }))
    } catch {
      // Table might not exist
    }

    // Trial conversion stats
    const trialStats = await sql`
      SELECT 
        COUNT(*) FILTER (WHERE "status" = 'TRIAL') as "inProgress",
        COUNT(*) FILTER (WHERE "status" = 'ACTIVE' AND "trialEndsAt" IS NOT NULL) as "converted"
      FROM "Organization"
    `

    const totalTrials = Number.parseInt(trialStats[0]?.inProgress) + Number.parseInt(trialStats[0]?.converted) || 0
    const converted = Number.parseInt(trialStats[0]?.converted) || 0
    const conversionRate = totalTrials > 0 ? Math.round((converted / totalTrials) * 100) : 0

    return NextResponse.json({
      overview: {
        totalOrganizations: Number.parseInt(orgStats[0]?.total) || 0,
        activeOrganizations: Number.parseInt(orgStats[0]?.active) || 0,
        trialOrganizations: Number.parseInt(orgStats[0]?.trial) || 0,
        suspendedOrganizations: Number.parseInt(orgStats[0]?.suspended) || 0,
      },
      planDistribution: planData,
      moduleAdoption,
      trialConversion: {
        totalTrials,
        converted,
        inProgress: Number.parseInt(trialStats[0]?.inProgress) || 0,
        conversionRate,
      },
    })
  } catch (error) {
    console.error("[v0] Failed to fetch analytics:", error)
    return NextResponse.json({
      overview: {
        totalOrganizations: 0,
        activeOrganizations: 0,
        trialOrganizations: 0,
        suspendedOrganizations: 0,
      },
      planDistribution: [],
      moduleAdoption: [],
      trialConversion: {
        totalTrials: 0,
        converted: 0,
        inProgress: 0,
        conversionRate: 0,
      },
    })
  }
}
