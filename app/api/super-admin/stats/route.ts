import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Get organization stats
    const orgStats = await sql`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE "status" = 'ACTIVE') as active,
        COUNT(*) FILTER (WHERE "status" = 'TRIAL') as trial,
        COUNT(*) FILTER (WHERE "status" = 'SUSPENDED') as suspended
      FROM "Organization"
    `

    // Get user count
    const userStats = await sql`SELECT COUNT(*) as total FROM "User"`

    // Get conference count
    const conferenceStats = await sql`SELECT COUNT(*) as total FROM "Conference"`

    // Get submission count
    const submissionStats = await sql`SELECT COUNT(*) as total FROM "Submission"`

    const stats = {
      organizations: {
        total: Number.parseInt(orgStats[0]?.total) || 0,
        active: Number.parseInt(orgStats[0]?.active) || 0,
        trial: Number.parseInt(orgStats[0]?.trial) || 0,
        suspended: Number.parseInt(orgStats[0]?.suspended) || 0,
      },
      users: {
        total: Number.parseInt(userStats[0]?.total) || 0,
      },
      conferences: {
        total: Number.parseInt(conferenceStats[0]?.total) || 0,
      },
      submissions: {
        total: Number.parseInt(submissionStats[0]?.total) || 0,
      },
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Failed to fetch stats:", error)
    return NextResponse.json(
      {
        organizations: { total: 0, active: 0, trial: 0, suspended: 0 },
        users: { total: 0 },
        conferences: { total: 0 },
        submissions: { total: 0 },
      },
      { status: 500 },
    )
  }
}
