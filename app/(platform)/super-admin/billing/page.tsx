import { neon } from "@neondatabase/serverless"
import { BillingClientPage } from "./billing-client"

const sql = neon(process.env.DATABASE_URL!)

async function getBillingData() {
  try {
    // Get organization counts by plan for MRR calculation
    const planCounts = await sql`
      SELECT 
        "subscriptionPlan",
        COUNT(*) as count
      FROM "Organization"
      WHERE status = 'ACTIVE'
      GROUP BY "subscriptionPlan"
    `

    // Define plan prices
    const planPrices: Record<string, number> = {
      BASIC: 99,
      PROFESSIONAL: 299,
      ENTERPRISE: 799,
    }

    // Calculate MRR
    let mrr = 0
    const planDistribution: any[] = []
    let totalOrgs = 0

    for (const plan of planCounts) {
      const count = Number(plan.count)
      const price = planPrices[plan.subscriptionPlan] || 0
      const revenue = count * price
      mrr += revenue
      totalOrgs += count
      planDistribution.push({
        planName: plan.subscriptionPlan,
        count,
        revenue,
        percentage: 0, // Will calculate after
      })
    }

    // Calculate percentages
    planDistribution.forEach((p) => {
      p.percentage = totalOrgs > 0 ? Math.round((p.count / totalOrgs) * 100) : 0
    })

    // Get recent payments as invoices
    const invoices = await sql`
      SELECT 
        p.id,
        p.amount,
        p.currency,
        p.status,
        p."createdAt",
        o.name as "organizationName"
      FROM "Payment" p
      LEFT JOIN "Organization" o ON p."organizationId" = o.id
      ORDER BY p."createdAt" DESC
      LIMIT 20
    `

    // Get subscription counts
    const activeSubscriptions = await sql`
      SELECT COUNT(*) as count FROM "Organization" WHERE status = 'ACTIVE'
    `

    const churnedThisMonth = await sql`
      SELECT COUNT(*) as count FROM "Organization" 
      WHERE status = 'SUSPENDED' 
      AND "updatedAt" > NOW() - INTERVAL '30 days'
    `

    return {
      mrr,
      arr: mrr * 12,
      activeSubscriptions: Number(activeSubscriptions[0]?.count || 0),
      churnedThisMonth: Number(churnedThisMonth[0]?.count || 0),
      planDistribution,
      invoices: invoices.map((inv: any) => ({
        ...inv,
        amount: Number(inv.amount),
      })),
    }
  } catch (error) {
    console.error("[v0] Error fetching billing data:", error)
    return {
      mrr: 0,
      arr: 0,
      activeSubscriptions: 0,
      churnedThisMonth: 0,
      planDistribution: [],
      invoices: [],
    }
  }
}

export default async function BillingPage() {
  const data = await getBillingData()
  return <BillingClientPage {...data} />
}
