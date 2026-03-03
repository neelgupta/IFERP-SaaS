import { neon } from "@neondatabase/serverless"
import { SuperAdminDashboardClient } from "./dashboard-client"

const sql = neon(process.env.DATABASE_URL!)

async function getOrganizationsData() {
  try {
    // Get all organizations with related counts
    const organizations = await sql`
      SELECT 
        o.id,
        o.name as "brandName",
        o.subdomain,
        o."primaryDomain",
        o.status,
        o."subscriptionPlan",
        o."trialEndDate" as "trialEndsAt",
        o."createdAt",
        (SELECT COUNT(*) FROM "User" u WHERE u."organizationId" = o.id) as "userCount",
        (SELECT COUNT(*) FROM "Conference" c WHERE c."organizationId" = o.id) as "conferenceCount",
        (SELECT COUNT(*) FROM "Submission" s WHERE s."organizationId" = o.id) as "submissionCount"
      FROM "Organization" o
      ORDER BY o."createdAt" DESC
    `

    // Transform to expected format
    const formattedOrgs = organizations.map((org: any) => ({
      id: org.id,
      brandName: org.brandName || "Unnamed Organization",
      subdomain: org.subdomain,
      primaryDomain: org.primaryDomain,
      status: org.status,
      subscriptionPlan: org.subscriptionPlan,
      trialEndsAt: org.trialEndsAt,
      subscriptionEndsAt: null,
      createdAt: new Date(org.createdAt),
      _count: {
        users: Number(org.userCount) || 0,
        conferences: Number(org.conferenceCount) || 0,
        submissions: Number(org.submissionCount) || 0,
      },
    }))

    return { organizations: formattedOrgs }
  } catch (error) {
    console.error("[v0] Error fetching organizations:", error)
    return { organizations: [] }
  }
}

export default async function SuperAdminPage() {
  const { organizations } = await getOrganizationsData()

  const stats = {
    total: organizations.length,
    active: organizations.filter((o: any) => o.status === "ACTIVE").length,
    trial: organizations.filter((o: any) => o.status === "TRIAL").length,
    suspended: organizations.filter((o: any) => o.status === "SUSPENDED").length,
    totalUsers: organizations.reduce((sum: number, o: any) => sum + o._count.users, 0),
    totalConferences: organizations.reduce((sum: number, o: any) => sum + o._count.conferences, 0),
  }

  return <SuperAdminDashboardClient organizations={organizations} stats={stats} />
}
