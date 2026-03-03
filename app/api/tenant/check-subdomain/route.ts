import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const subdomain = request.nextUrl.searchParams.get("subdomain")

    if (!subdomain) {
      return NextResponse.json({ error: "Subdomain is required" }, { status: 400 })
    }

    // Check if subdomain matches pattern
    if (!/^[a-z0-9-]{3,}$/.test(subdomain)) {
      return NextResponse.json({ available: false, reason: "Invalid format" })
    }

    // Check reserved subdomains
    const reserved = ["www", "api", "admin", "app", "mail", "ftp", "localhost", "staging", "dev", "test"]
    if (reserved.includes(subdomain)) {
      return NextResponse.json({ available: false, reason: "Reserved subdomain" })
    }

    const existing = await sql`
      SELECT id FROM "Organization" WHERE subdomain = ${subdomain} LIMIT 1
    `

    return NextResponse.json({
      available: existing.length === 0,
      reason: existing.length > 0 ? "Already taken" : undefined,
    })
  } catch (error) {
    console.error("[check-subdomain] Error:", error)
    return NextResponse.json({ error: "Failed to check subdomain" }, { status: 500 })
  }
}
