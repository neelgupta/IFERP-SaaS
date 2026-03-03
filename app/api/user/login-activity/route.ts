import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// Parse user agent for device/browser info
function parseUserAgent(userAgent: string | null): string {
  if (!userAgent) return "Unknown"

  let browser = "Unknown"
  let device = "Unknown"

  // Browser detection
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
    browser = "Chrome"
  } else if (userAgent.includes("Firefox")) {
    browser = "Firefox"
  } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
    browser = "Safari"
  } else if (userAgent.includes("Edg")) {
    browser = "Edge"
  }

  // OS detection
  if (userAgent.includes("Windows")) {
    device = "Windows"
  } else if (userAgent.includes("Mac OS X") || userAgent.includes("Macintosh")) {
    device = "MacOS"
  } else if (userAgent.includes("Android")) {
    device = "Android"
  } else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) {
    device = "iOS"
  } else if (userAgent.includes("Linux")) {
    device = "Linux"
  }

  return `${browser} / ${device}`
}

// Format date for display
function formatLoginDate(date: Date): string {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const loginDate = new Date(date)
  const loginDay = new Date(loginDate.getFullYear(), loginDate.getMonth(), loginDate.getDate())

  const timeStr = loginDate.toLocaleTimeString("en-US", { 
    hour: "numeric", 
    minute: "2-digit",
    hour12: true 
  })

  if (loginDay.getTime() === today.getTime()) {
    return `Today, ${timeStr}`
  } else if (loginDay.getTime() === yesterday.getTime()) {
    return `Yesterday, ${timeStr}`
  } else {
    return loginDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: loginDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    }) + `, ${timeStr}`
  }
}

// Simple IP to location (placeholder - in production use a geo-IP service)
function getLocationFromIp(ip: string | null): string {
  if (!ip || ip === "Unknown" || ip === "127.0.0.1" || ip === "::1") {
    return "Local"
  }
  // In production, you would use a service like MaxMind, ip-api.com, or ipinfo.io
  // For now, return a placeholder
  return "Unknown Location"
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch from login_history table (primary source) - includes geo data
    const loginEvents = await sql`
      SELECT 
        id,
        created_at as "createdAt",
        ip_address as "ipAddress",
        user_agent as "userAgent",
        status,
        country,
        city
      FROM login_history
      WHERE user_id = ${session.id}
      ORDER BY created_at DESC
      LIMIT 15
    `

    // Also get from UserSession as fallback for older logins - includes geo data
    const sessionLogins = await sql`
      SELECT 
        id,
        "createdAt",
        "ipAddress",
        "userAgent",
        'SUCCESS' as status,
        country,
        city
      FROM "UserSession"
      WHERE "userId" = ${session.id}
      ORDER BY "createdAt" DESC
      LIMIT 10
    `

    // Combine and deduplicate by timestamp (within 1 minute)
    const allActivities = [...loginEvents, ...sessionLogins]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // Deduplicate entries that are within 1 minute of each other
    const dedupedActivities = allActivities.filter((activity, index) => {
      if (index === 0) return true
      const prevTime = new Date(allActivities[index - 1].createdAt).getTime()
      const currTime = new Date(activity.createdAt).getTime()
      return Math.abs(prevTime - currTime) > 60000 // More than 1 minute apart
    }).slice(0, 10)

    // Format for display
    const formattedActivities = dedupedActivities.map((activity) => {
      // Build location from geo data stored in DB
      let location = ""
      if (activity.city && activity.country) {
        location = `${activity.city}, ${activity.country}`
      } else if (activity.country) {
        location = activity.country
      } else if (activity.city) {
        location = activity.city
      } else {
        location = getLocationFromIp(activity.ipAddress)
      }
      
      return {
        id: activity.id,
        dateTime: formatLoginDate(new Date(activity.createdAt)),
        device: parseUserAgent(activity.userAgent),
        location,
        status: activity.status === "SUCCESS" ? "Success" : activity.status === "FAILED" ? "Failed" : "Success",
        ipAddress: activity.ipAddress || "Unknown",
      }
    })

    return NextResponse.json({ activities: formattedActivities })
  } catch (error) {
    console.error("Error fetching login activity:", error)
    return NextResponse.json(
      { error: "Failed to fetch login activity" },
      { status: 500 }
    )
  }
}
