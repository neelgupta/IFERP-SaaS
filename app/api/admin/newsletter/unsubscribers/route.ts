import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

function maskEmail(email: string): string {
  const [local, domain] = email.split("@")
  if (!local || !domain) return "***@***.***"
  const maskedLocal =
    local.length <= 2
      ? local[0] + "*"
      : local[0] + "*".repeat(Math.max(local.length - 2, 1)) + local[local.length - 1]
  const domainParts = domain.split(".")
  const mainDomain = domainParts[0]
  const maskedDomain =
    mainDomain.length <= 2
      ? mainDomain[0] + "*"
      : mainDomain[0] + "*".repeat(Math.max(mainDomain.length - 2, 1)) + mainDomain[mainDomain.length - 1]
  return `${maskedLocal}@${maskedDomain}.${domainParts.slice(1).join(".")}`
}

function maskName(name: string | null): string {
  if (!name || name.trim() === "") return "--"
  const trimmed = name.trim()
  if (trimmed.length <= 2) return trimmed[0] + "*"
  return trimmed[0] + "*".repeat(trimmed.length - 2) + trimmed[trimmed.length - 1]
}

export async function GET(request: NextRequest) {
  try {
    const { session } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)))
    const search = searchParams.get("search")?.trim() || ""
    const offset = (page - 1) * limit

    const sql = neon(process.env.DATABASE_URL)

    let unsubscribers
    let countResult

    if (search) {
      // Search by email (server does the matching, returns masked)
      unsubscribers = await sql`
        SELECT email, "firstName", "lastName", plan_name, unsubscribed_at
        FROM synced_contacts
        WHERE unsubscribed_at IS NOT NULL
          AND (
            LOWER(email) LIKE LOWER(${"%" + search + "%"})
            OR LOWER("firstName") LIKE LOWER(${"%" + search + "%"})
            OR LOWER("lastName") LIKE LOWER(${"%" + search + "%"})
          )
        ORDER BY unsubscribed_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      countResult = await sql`
        SELECT COUNT(*)::int as total
        FROM synced_contacts
        WHERE unsubscribed_at IS NOT NULL
          AND (
            LOWER(email) LIKE LOWER(${"%" + search + "%"})
            OR LOWER("firstName") LIKE LOWER(${"%" + search + "%"})
            OR LOWER("lastName") LIKE LOWER(${"%" + search + "%"})
          )
      `
    } else {
      unsubscribers = await sql`
        SELECT email, "firstName", "lastName", plan_name, unsubscribed_at
        FROM synced_contacts
        WHERE unsubscribed_at IS NOT NULL
        ORDER BY unsubscribed_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      countResult = await sql`
        SELECT COUNT(*)::int as total
        FROM synced_contacts
        WHERE unsubscribed_at IS NOT NULL
      `
    }

    const total = countResult[0]?.total || 0
    const totalPages = Math.ceil(total / limit)

    const maskedData = unsubscribers.map((row: any) => ({
      maskedEmail: maskEmail(row.email),
      maskedName: `${maskName(row.firstName)} ${row.lastName ? maskName(row.lastName)[0] + "." : ""}`.trim(),
      plan: row.plan_name || "--",
      unsubscribedAt: row.unsubscribed_at,
    }))

    return NextResponse.json({
      unsubscribers: maskedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error("Failed to fetch unsubscribers:", error)
    return NextResponse.json({ error: "Failed to fetch unsubscribers" }, { status: 500 })
  }
}
