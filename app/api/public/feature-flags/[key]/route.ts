import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// Public endpoint to check if a feature flag is enabled
// This is used by the frontend to conditionally render features
export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const { key } = await params

    const flags = await sql`
      SELECT enabled FROM "FeatureFlag"
      WHERE key = ${key} AND "organizationId" IS NULL
      LIMIT 1
    `

    // If flag doesn't exist, default to disabled
    const enabled = flags.length > 0 ? flags[0].enabled : false

    return NextResponse.json({
      key,
      enabled,
    })
  } catch (error) {
    console.error("Error fetching feature flag:", error)
    // On error, default to disabled for safety
    return NextResponse.json({
      key: (await params).key,
      enabled: false,
    })
  }
}
