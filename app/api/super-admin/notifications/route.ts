import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Get recent organization events as notifications
    const recentOrgs = await sql`
      SELECT 
        o."id",
        o."name",
        o."brandName",
        o."status",
        o."subscriptionPlan",
        o."createdAt",
        o."updatedAt"
      FROM "Organization" o
      WHERE o."createdAt" >= NOW() - INTERVAL '30 days'
         OR o."updatedAt" >= NOW() - INTERVAL '7 days'
      ORDER BY o."updatedAt" DESC
      LIMIT 20
    `

    const notifications = recentOrgs.map((org: any, index: number) => {
      const isNew = new Date(org.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000
      const type = org.status === "SUSPENDED" ? "error" : org.status === "TRIAL" ? "warning" : "success"

      let title = "Organization Update"
      let message = `${org.brandName || org.name} status updated`

      if (isNew) {
        title = "New Organization Signup"
        message = `${org.brandName || org.name} has signed up for ${org.subscriptionPlan} plan`
      } else if (org.status === "SUSPENDED") {
        title = "Organization Suspended"
        message = `${org.brandName || org.name} has been suspended`
      }

      return {
        id: index + 1,
        title,
        message,
        time: getRelativeTime(new Date(org.updatedAt)),
        unread: isNew,
        type,
        organizationId: org.id,
      }
    })

    return NextResponse.json({ notifications })
  } catch (error) {
    console.error("[v0] Failed to fetch notifications:", error)
    return NextResponse.json({ notifications: [] }, { status: 500 })
  }
}

function getRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins} minutes ago`
  if (diffHours < 24) return `${diffHours} hours ago`
  if (diffDays === 1) return "1 day ago"
  return `${diffDays} days ago`
}
