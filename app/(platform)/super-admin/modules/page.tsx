import { neon } from "@neondatabase/serverless"
import { ModulesClientPage } from "./modules-client"

const sql = neon(process.env.DATABASE_URL!)

// Default modules configuration
const DEFAULT_MODULES = [
  {
    id: "module-cms",
    name: "Conference Management",
    description: "Complete conference lifecycle management with submissions, reviews, and scheduling",
    pricingModel: "INCLUDED",
    price: 0,
    isActive: true,
    status: "PRODUCTION",
    features: [
      "Conference creation and setup",
      "Paper submission portal",
      "Peer review management",
      "Session scheduling",
      "Registration management",
      "Certificate generation",
    ],
  },
  {
    id: "module-messaging",
    name: "Sales Messaging",
    description: "Direct communication with paper authors and attendees",
    pricingModel: "ADDON",
    price: 49,
    isActive: true,
    status: "PRODUCTION",
    features: [
      "Direct messaging to authors",
      "Email integration via SendGrid",
      "Contact masking for compliance",
      "Audit logging",
      "Team inbox management",
    ],
  },
  {
    id: "module-newsletter",
    name: "Newsletter & Campaigns",
    description: "Email marketing and newsletter management for conferences",
    pricingModel: "ADDON",
    price: 79,
    isActive: true,
    status: "PRODUCTION",
    features: [
      "Campaign creation and scheduling",
      "Subscriber group management",
      "Template library",
      "Analytics and tracking",
      "SendGrid integration",
    ],
  },
  {
    id: "module-campus",
    name: "Campus Partner",
    description: "Faculty and student management for academic partners",
    pricingModel: "ADDON",
    price: 99,
    isActive: true,
    status: "BETA",
    features: ["Faculty profiles", "Student enrollment", "Academic institution integration", "Collaboration tools"],
  },
]

async function getModulesData() {
  try {
    // Get module subscriptions from the database
    const subscriptions = await sql`
      SELECT "moduleName", COUNT(*) as count
      FROM "ModuleSubscription"
      WHERE "isEnabled" = true
      GROUP BY "moduleName"
    `

    const moduleStats: Record<string, { subscriptions: number; revenue: number }> = {}
    let totalRevenue = 0

    for (const mod of DEFAULT_MODULES) {
      const subData = subscriptions.find((s: any) => s.moduleName === mod.id || s.moduleName === mod.name)
      const subCount = subData ? Number(subData.count) : 0
      const revenue = mod.pricingModel === "ADDON" ? subCount * mod.price : 0
      moduleStats[mod.id] = { subscriptions: subCount, revenue }
      if (mod.pricingModel === "ADDON") {
        totalRevenue += revenue
      }
    }

    return {
      modules: DEFAULT_MODULES,
      moduleStats,
      totalRevenue,
    }
  } catch (error) {
    console.error("[v0] Error fetching modules data:", error)
    return {
      modules: DEFAULT_MODULES,
      moduleStats: {},
      totalRevenue: 0,
    }
  }
}

export default async function ModulesPage() {
  const { modules, moduleStats, totalRevenue } = await getModulesData()

  return <ModulesClientPage modules={modules} moduleStats={moduleStats} totalRevenue={totalRevenue} />
}
