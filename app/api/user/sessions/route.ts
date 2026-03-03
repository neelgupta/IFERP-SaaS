import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { headers } from "next/headers"

const sql = neon(process.env.DATABASE_URL!)

// Parse user agent for device/browser info
function parseUserAgent(userAgent: string | null): { device: string; browser: string } {
  if (!userAgent) return { device: "Unknown", browser: "Unknown" }

  // Browser detection
  let browser = "Unknown"
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
    browser = "Chrome"
  } else if (userAgent.includes("Firefox")) {
    browser = "Firefox"
  } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
    browser = "Safari"
  } else if (userAgent.includes("Edg")) {
    browser = "Edge"
  } else if (userAgent.includes("Opera") || userAgent.includes("OPR")) {
    browser = "Opera"
  }

  // OS/Device detection
  let device = "Unknown"
  if (userAgent.includes("Windows")) {
    device = "Windows"
  } else if (userAgent.includes("Mac OS X") || userAgent.includes("Macintosh")) {
    device = "MacOS"
  } else if (userAgent.includes("Linux") && !userAgent.includes("Android")) {
    device = "Linux"
  } else if (userAgent.includes("Android")) {
    device = "Android"
  } else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) {
    device = "iOS"
  }

  return { device, browser }
}

// Format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Now"
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`
  
  return date.toLocaleDateString("en-US", { 
    month: "short", 
    day: "numeric", 
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined 
  })
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get current session token from cookie
    const { cookies } = await import("next/headers")
    const cookieStore = await cookies()
    const currentToken = cookieStore.get("session_token")?.value

    // Get current request info for updating current session
    const headersList = await headers()
    const currentUserAgent = headersList.get("user-agent") || null
    const currentIp = headersList.get("x-forwarded-for")?.split(",")[0] || 
                      headersList.get("x-real-ip") || 
                      null
    // Vercel free geo headers
    const currentCountry = headersList.get("x-vercel-ip-country") || null
    const currentCity = headersList.get("x-vercel-ip-city") || null

    // Fetch all active sessions for this user
    const sessions = await sql`
      SELECT 
        id,
        token,
        "userAgent",
        "ipAddress",
        country,
        city,
        "createdAt",
        "lastActivityAt",
        "expiresAt"
      FROM "UserSession"
      WHERE "userId" = ${session.id}
        AND "expiresAt" > NOW()
      ORDER BY "lastActivityAt" DESC NULLS LAST
      LIMIT 10
    `

    // Format sessions for response
    const formattedSessions = sessions.map((s) => {
      // Detect current session by token match
      const isCurrentSession = s.token === currentToken
      
      // For current session, use request headers if DB values are null
      const effectiveUserAgent = isCurrentSession && !s.userAgent ? currentUserAgent : s.userAgent
      const { device, browser } = parseUserAgent(effectiveUserAgent)
      
      // Handle date - use createdAt as fallback, ensure valid date
      const lastActiveDate = s.lastActivityAt || s.createdAt
      const parsedDate = new Date(lastActiveDate)
      const isValidDate = !isNaN(parsedDate.getTime()) && parsedDate.getFullYear() > 2020
      
      // Build location string from geo data
      const country = s.country || (isCurrentSession ? currentCountry : null)
      const city = s.city || (isCurrentSession ? currentCity : null)
      let location = ""
      if (city && country) {
        location = `${city}, ${country}`
      } else if (country) {
        location = country
      } else if (city) {
        location = city
      }
      
      return {
        id: s.id,
        device: `${browser} / ${device}`,
        browser,
        os: device,
        ipAddress: s.ipAddress || (isCurrentSession ? currentIp : null) || "Unknown",
        location: location || null,
        lastActive: isCurrentSession ? "Now" : (isValidDate ? formatRelativeTime(parsedDate) : "Recently"),
        lastActiveAt: lastActiveDate,
        createdAt: s.createdAt,
        isCurrent: isCurrentSession,
      }
    })

    // Sort to put current session first
    formattedSessions.sort((a, b) => (b.isCurrent ? 1 : 0) - (a.isCurrent ? 1 : 0))

    // Update current session with latest info if missing
    const currentSession = sessions.find(s => s.token === currentToken)
    if (currentSession && (!currentSession.userAgent || !currentSession.ipAddress || !currentSession.country)) {
      sql`
        UPDATE "UserSession"
        SET 
          "userAgent" = COALESCE("userAgent", ${currentUserAgent}),
          "ipAddress" = COALESCE("ipAddress", ${currentIp}),
          country = COALESCE(country, ${currentCountry}),
          city = COALESCE(city, ${currentCity}),
          "lastActivityAt" = NOW()
        WHERE token = ${currentToken}
      `.catch(() => {}) // Fire and forget - don't block response
    }

    return NextResponse.json({ sessions: formattedSessions })
  } catch (error) {
    console.error("Error fetching sessions:", error)
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 }
    )
  }
}

// Sign out all other sessions
export async function DELETE() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get current session token from cookie
    const { cookies } = await import("next/headers")
    const cookieStore = await cookies()
    const currentToken = cookieStore.get("session_token")?.value
    
    // Delete all sessions except current one (identified by token)
    const result = await sql`
      DELETE FROM "UserSession"
      WHERE "userId" = ${session.id}
        AND token != ${currentToken || ""}
      RETURNING id
    `

    return NextResponse.json({ 
      success: true, 
      message: `Signed out of ${result.length} other session(s)`,
      count: result.length
    })
  } catch (error) {
    console.error("Error signing out sessions:", error)
    return NextResponse.json(
      { error: "Failed to sign out sessions" },
      { status: 500 }
    )
  }
}
