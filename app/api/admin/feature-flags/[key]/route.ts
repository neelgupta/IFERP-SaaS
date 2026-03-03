import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

// GET - Get a specific feature flag by key
export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const { key } = await params

    const flags = await sql`
      SELECT * FROM "FeatureFlag"
      WHERE key = ${key} AND "organizationId" IS NULL
      LIMIT 1
    `

    if (flags.length === 0) {
      return NextResponse.json({ error: "Feature flag not found" }, { status: 404 })
    }

    return NextResponse.json({ flag: flags[0] })
  } catch (error) {
    console.error("Error fetching feature flag:", error)
    return NextResponse.json({ error: "Failed to fetch feature flag" }, { status: 500 })
  }
}

// PATCH - Update a feature flag (toggle enabled/disabled)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const { key } = await params
    const body = await request.json()
    const { enabled, name, description } = body

    // Build dynamic update
    const updateFields = [`"updatedAt" = CURRENT_TIMESTAMP`]

    if (typeof enabled === "boolean") {
      updateFields.push(`enabled = ${enabled}`)
      if (enabled) {
        updateFields.push(`"enabledAt" = CURRENT_TIMESTAMP`)
      } else {
        updateFields.push(`"disabledAt" = CURRENT_TIMESTAMP`)
      }
    }

    if (name !== undefined) {
      updateFields.push(`name = '${name.replace(/'/g, "''")}'`)
    }

    if (description !== undefined) {
      updateFields.push(`description = '${(description || "").replace(/'/g, "''")}'`)
    }

    const result = await sql`
      UPDATE "FeatureFlag"
      SET 
        "updatedAt" = CURRENT_TIMESTAMP,
        enabled = COALESCE(${enabled}, enabled),
        "enabledAt" = CASE WHEN ${enabled} = true THEN CURRENT_TIMESTAMP ELSE "enabledAt" END,
        "disabledAt" = CASE WHEN ${enabled} = false THEN CURRENT_TIMESTAMP ELSE "disabledAt" END,
        name = COALESCE(${name || null}, name),
        description = COALESCE(${description || null}, description)
      WHERE key = ${key} AND "organizationId" IS NULL
      RETURNING *
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Feature flag not found" }, { status: 404 })
    }

    return NextResponse.json({ flag: result[0] })
  } catch (error) {
    console.error("Error updating feature flag:", error)
    return NextResponse.json({ error: "Failed to update feature flag" }, { status: 500 })
  }
}

// DELETE - Delete a feature flag
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const { key } = await params

    const result = await sql`
      DELETE FROM "FeatureFlag"
      WHERE key = ${key} AND "organizationId" IS NULL
      RETURNING id
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Feature flag not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting feature flag:", error)
    return NextResponse.json({ error: "Failed to delete feature flag" }, { status: 500 })
  }
}
