import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

// GET - List add-ons for a conference
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const conferenceId = searchParams.get("conferenceId")

    if (!conferenceId) {
      return NextResponse.json({ error: "Conference ID is required" }, { status: 400 })
    }

    const addons = await sql`
      SELECT 
        id,
        name,
        description,
        price,
        currency,
        category,
        "maxQuantity",
        "isActive",
        "sortOrder",
        metadata,
        "createdAt",
        "updatedAt"
      FROM "AddOn"
      WHERE "conferenceId" = ${conferenceId}
        AND "isActive" = true
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    `

    return NextResponse.json({ addons })
  } catch (error) {
    console.error("Error fetching add-ons:", error)
    return NextResponse.json({ error: "Failed to fetch add-ons" }, { status: 500 })
  }
}

// POST - Create a new add-on (admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const body = await request.json()

    const {
      conferenceId,
      name,
      description,
      price,
      currency = "INR",
      category,
      maxQuantity,
      metadata = {},
    } = body

    if (!conferenceId || !name || price === undefined || !category) {
      return NextResponse.json(
        { error: "Conference ID, name, price, and category are required" },
        { status: 400 }
      )
    }

    // Verify conference belongs to tenant
    const conference = await sql`
      SELECT id FROM "Conference" 
      WHERE id = ${conferenceId} AND "organizationId" = ${tenant.id}
    `

    if (conference.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    // Get max sort order
    const maxOrder = await sql`
      SELECT COALESCE(MAX("sortOrder"), 0) as max FROM "AddOn" 
      WHERE "conferenceId" = ${conferenceId}
    `

    const id = `addon_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    const sortOrder = (maxOrder[0]?.max || 0) + 1

    await sql`
      INSERT INTO "AddOn" (
        id, "organizationId", "conferenceId", name, description, 
        price, currency, category, "maxQuantity", "isActive", 
        "sortOrder", metadata, "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${tenant.id}, ${conferenceId}, ${name}, ${description || null},
        ${price}, ${currency}, ${category}, ${maxQuantity || null}, true,
        ${sortOrder}, ${JSON.stringify(metadata)}, NOW(), NOW()
      )
    `

    return NextResponse.json({
      success: true,
      id,
      message: "Add-on created successfully",
    })
  } catch (error) {
    console.error("Error creating add-on:", error)
    return NextResponse.json({ error: "Failed to create add-on" }, { status: 500 })
  }
}
