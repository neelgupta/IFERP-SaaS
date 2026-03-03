import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || "all"
    const search = searchParams.get("search") || ""

    const query = sql`
      SELECT 
        dr.*,
        o.name as "organizationName",
        o.slug as "organizationSlug",
        u."firstName" || ' ' || u."lastName" as "requestedByName",
        u.email as "requestedByEmail",
        au."firstName" || ' ' || au."lastName" as "approvedByName"
      FROM deletion_requests dr
      JOIN "Organization" o ON dr."organizationId" = o.id
      JOIN "User" u ON dr."requestedById" = u.id
      LEFT JOIN "User" au ON dr."approvedById" = au.id
      WHERE 1=1
        ${status !== "all" ? sql`AND dr.status = ${status.toUpperCase()}` : sql``}
        ${search ? sql`AND (o.name ILIKE ${"%" + search + "%"} OR u.email ILIKE ${"%" + search + "%"})` : sql``}
      ORDER BY 
        CASE dr.status 
          WHEN 'PENDING' THEN 1 
          WHEN 'APPROVED' THEN 2 
          ELSE 3 
        END,
        dr."requestedAt" DESC
    `

    // Get stats
    const stats = await sql`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'PENDING') as pending,
        COUNT(*) FILTER (WHERE status = 'APPROVED') as approved,
        COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected,
        COUNT(*) FILTER (WHERE status = 'EXECUTED') as executed,
        COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled
      FROM deletion_requests
    `

    return NextResponse.json({
      requests: query,
      stats: stats[0],
    })
  } catch (error: any) {
    console.error("Error fetching deletion requests:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
