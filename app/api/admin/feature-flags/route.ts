import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// GET - List all feature flags
export async function GET(request: NextRequest) {
  try {
    const flags = await sql`
      SELECT 
        id,
        key,
        name,
        description,
        enabled,
        "createdAt",
        "updatedAt"
      FROM "FeatureFlag"
      ORDER BY name ASC
    `

    return NextResponse.json({ flags })
  } catch (error) {
    console.error("Error fetching feature flags:", error)
    return NextResponse.json({ error: "Failed to fetch feature flags" }, { status: 500 })
  }
}

// POST - Create a new feature flag
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { key, name, description, enabled = false } = body

    if (!key || !name) {
      return NextResponse.json({ error: "Key and name are required" }, { status: 400 })
    }

    const result = await sql`
      INSERT INTO "FeatureFlag" (key, name, description, enabled, "createdAt", "updatedAt")
      VALUES (${key}, ${name}, ${description || null}, ${enabled}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *
    `

    return NextResponse.json({ flag: result[0] })
  } catch (error: any) {
    console.error("Error creating feature flag:", error)
    if (error.message?.includes("duplicate key")) {
      return NextResponse.json({ error: "Feature flag with this key already exists" }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to create feature flag" }, { status: 500 })
  }
}
