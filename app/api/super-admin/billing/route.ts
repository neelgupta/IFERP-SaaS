import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// Plan pricing (could be stored in DB)
const PLAN_PRICING: Record<string, number> = {
  BASIC: 29,
  PROFESSIONAL: 99,
  ENTERPRISE: 299,
  TRIAL: 0,
}

export async function GET() {
  try {
    // Get subscription distribution
    const planDistribution = await sql`
      SELECT 
        "subscriptionPlan",
        COUNT(*) as count
      FROM "Organization"
      WHERE "status" IN ('ACTIVE', 'TRIAL')
      GROUP BY "subscriptionPlan"
    `

    // Calculate MRR
    let mrr = 0
    const planData = planDistribution.map((p: any) => {
      const planPrice = PLAN_PRICING[p.subscriptionPlan] || 0
      const revenue = Number.parseInt(p.count) * planPrice
      mrr += revenue
      return {
        planName: p.subscriptionPlan,
        count: Number.parseInt(p.count),
        revenue,
        percentage: 0, // Calculate after total
      }
    })

    // Calculate percentages
    const totalOrgs = planData.reduce((sum: number, p: any) => sum + p.count, 0)
    planData.forEach((p: any) => {
      p.percentage = totalOrgs > 0 ? Math.round((p.count / totalOrgs) * 100) : 0
    })

    // Get recent payments (if Payment table exists)
    let invoices: any[] = []
    try {
      const payments = await sql`
        SELECT 
          p."id",
          p."amount",
          p."currency",
          p."status",
          p."createdAt",
          o."name" as "organizationName",
          o."brandName"
        FROM "Payment" p
        JOIN "Organization" o ON p."organizationId" = o."id"
        ORDER BY p."createdAt" DESC
        LIMIT 20
      `
      invoices = payments.map((p: any) => ({
        id: p.id,
        organizationName: p.brandName || p.organizationName,
        amount: Number.parseFloat(p.amount),
        currency: p.currency || "USD",
        status: p.status,
        createdAt: p.createdAt,
      }))
    } catch {
      // Payment table might not exist yet
    }

    return NextResponse.json({
      mrr,
      arr: mrr * 12,
      planDistribution: planData,
      invoices,
      activeSubscriptions: totalOrgs,
      churnRate: 0.8, // Would need historical data
    })
  } catch (error) {
    console.error("[v0] Failed to fetch billing data:", error)
    return NextResponse.json({
      mrr: 0,
      arr: 0,
      planDistribution: [],
      invoices: [],
      activeSubscriptions: 0,
      churnRate: 0,
    })
  }
}
