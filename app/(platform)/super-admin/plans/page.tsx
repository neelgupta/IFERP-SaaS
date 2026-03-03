import { neon } from "@neondatabase/serverless"
import { PlansClientPage } from "./plans-client"

const sql = neon(process.env.DATABASE_URL!)

// Enforced limits per plan - these are the actual limits checked by subscription-limits.ts
// When a plan is assigned, Organization.maxUsers and Organization.maxConferences should be set to these values
const ENFORCED_LIMITS: Record<string, { maxUsers: number; maxConferences: number; maxSubmissions: number; storageGB: number }> = {
  FREE:         { maxUsers: 10,    maxConferences: 5,   maxSubmissions: 500,   storageGB: 2 },
  BASIC:        { maxUsers: 50,    maxConferences: 10,  maxSubmissions: 2000,  storageGB: 5 },
  PROFESSIONAL: { maxUsers: 200,   maxConferences: 50,  maxSubmissions: 10000, storageGB: 25 },
  ENTERPRISE:   { maxUsers: -1, maxConferences: -1, maxSubmissions: -1, storageGB: 100 },
}

// Default plans configuration - used when no plans exist in DB
const DEFAULT_PLANS = [
  {
    id: "plan_free",
    name: "FREE",
    displayName: "Free",
    description: "For evaluation and small events",
    basePrice: 0,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      maxConferencesPerYear: 1,
      maxSubmissionsPerConference: 50,
      storageGB: 2,
      includedAdminUsers: 1,
      pricePerAdditionalAdmin: 0,
      customDomain: false,
      whiteLabelTier: "NONE",
      apiAccess: false,
      prioritySupport: false,
    },
    enforcedLimits: ENFORCED_LIMITS.FREE,
  },
  {
    id: "plan_basic",
    name: "BASIC",
    displayName: "Basic",
    description: "For small organizations getting started",
    basePrice: 99,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      maxConferencesPerYear: 2,
      maxSubmissionsPerConference: 100,
      storageGB: 5,
      includedAdminUsers: 2,
      pricePerAdditionalAdmin: 10,
      customDomain: false,
      whiteLabelTier: "NONE",
      apiAccess: false,
      prioritySupport: false,
    },
    enforcedLimits: ENFORCED_LIMITS.BASIC,
  },
  {
    id: "plan_professional",
    name: "PROFESSIONAL",
    displayName: "Professional",
    description: "For growing organizations",
    basePrice: 299,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      maxConferencesPerYear: 10,
      maxSubmissionsPerConference: 500,
      storageGB: 25,
      includedAdminUsers: 5,
      pricePerAdditionalAdmin: 15,
      customDomain: true,
      whiteLabelTier: "BASIC",
      apiAccess: true,
      prioritySupport: false,
    },
    enforcedLimits: ENFORCED_LIMITS.PROFESSIONAL,
  },
  {
    id: "plan_enterprise",
    name: "ENTERPRISE",
    displayName: "Enterprise",
    description: "For large organizations with advanced needs",
    basePrice: 799,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      maxConferencesPerYear: -1,
      maxSubmissionsPerConference: -1,
      storageGB: 100,
      includedAdminUsers: 20,
      pricePerAdditionalAdmin: 20,
      customDomain: true,
      whiteLabelTier: "FULL",
      apiAccess: true,
      prioritySupport: true,
    },
    enforcedLimits: ENFORCED_LIMITS.ENTERPRISE,
  },
]

async function getPlansData() {
  try {
    // Get organizations grouped by subscription plan
    const orgs = await sql`
      SELECT 
        "subscriptionPlan",
        COUNT(*) as count
      FROM "Organization"
      WHERE status = 'ACTIVE'
      GROUP BY "subscriptionPlan"
    `

    // Calculate stats per plan
    const planStats: Record<string, { orgCount: number; mrr: number }> = {}
    let totalMRR = 0

    for (const plan of DEFAULT_PLANS) {
      const orgData = orgs.find((o: any) => o.subscriptionPlan === plan.name)
      const orgCount = orgData ? Number(orgData.count) : 0
      const mrr = orgCount * plan.basePrice
      planStats[plan.id] = { orgCount, mrr }
      totalMRR += mrr
    }

    // Get total active subscriptions
    const totalSubs = await sql`
      SELECT COUNT(*) as count FROM "Organization" WHERE status = 'ACTIVE'
    `

    return {
      plans: DEFAULT_PLANS,
      planStats,
      totalMRR,
      totalSubscriptions: Number(totalSubs[0]?.count || 0),
    }
  } catch (error) {
    console.error("[v0] Error fetching plans data:", error)
    return {
      plans: DEFAULT_PLANS,
      planStats: {},
      totalMRR: 0,
      totalSubscriptions: 0,
    }
  }
}

export default async function SubscriptionPlansPage() {
  const { plans, planStats, totalMRR, totalSubscriptions } = await getPlansData()

  return (
    <PlansClientPage plans={plans} planStats={planStats} totalMRR={totalMRR} totalSubscriptions={totalSubscriptions} />
  )
}
