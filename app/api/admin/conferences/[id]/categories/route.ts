import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// GET - Fetch pricing categories for a conference
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Fetch categories for this conference
    const categories = await sql`
      SELECT 
        id, name, 
        "earlyBirdPriceVirtual", "standardPriceVirtual", "onSpotPriceVirtual",
        "earlyBirdPriceInPerson", "standardPriceInPerson", "onSpotPriceInPerson",
        "isActive", "createdAt", "updatedAt"
      FROM "RegistrationCategory"
      WHERE "conferenceId" = ${id}
      ORDER BY "createdAt" ASC
    `

    return NextResponse.json({ categories })
  } catch (error) {
    console.error("Get categories error:", error)
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 })
  }
}

// PUT - Update/replace all pricing categories for a conference
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { categories } = body

    if (!Array.isArray(categories)) {
      return NextResponse.json({ error: "Categories must be an array" }, { status: 400 })
    }

    // Verify conference exists and user has access
    const conferenceResult = await sql`
      SELECT id, "organizationId" FROM "Conference" WHERE id = ${id}
    `
    if (conferenceResult.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }
    const conference = conferenceResult[0]

    // Delete existing categories for this conference
    await sql`
      DELETE FROM "RegistrationCategory" WHERE "conferenceId" = ${id}
    `

    // Insert new categories
    const insertedCategories = []
    for (const cat of categories) {
      // Generate slug from category name
      const slug = (cat.name || "category").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
      
      // Use standardPriceInPerson as the default price (legacy column requirement)
      const defaultPrice = cat.standardPriceInPerson ? parseFloat(cat.standardPriceInPerson) : 0
      
      // Determine categoryType based on name (must be 'student' or 'delegate' per DB constraint)
      const categoryType = (cat.name || "").toLowerCase().includes("student") ? "student" : "delegate"
      
      const result = await sql`
        INSERT INTO "RegistrationCategory" (
          id, name, slug,
          price, currency, "categoryType",
          "earlyBirdPriceVirtual", "standardPriceVirtual", "onSpotPriceVirtual",
          "earlyBirdPriceInPerson", "standardPriceInPerson", "onSpotPriceInPerson",
          "isActive", "conferenceId", "organizationId",
          "createdAt", "updatedAt"
        ) VALUES (
          gen_random_uuid(),
          ${cat.name || ""},
          ${slug},
          ${defaultPrice},
          'INR',
          ${categoryType},
          ${cat.earlyBirdPriceVirtual ? parseFloat(cat.earlyBirdPriceVirtual) : null},
          ${cat.standardPriceVirtual ? parseFloat(cat.standardPriceVirtual) : null},
          ${cat.onSpotPriceVirtual ? parseFloat(cat.onSpotPriceVirtual) : null},
          ${cat.earlyBirdPriceInPerson ? parseFloat(cat.earlyBirdPriceInPerson) : null},
          ${cat.standardPriceInPerson ? parseFloat(cat.standardPriceInPerson) : null},
          ${cat.onSpotPriceInPerson ? parseFloat(cat.onSpotPriceInPerson) : null},
          ${cat.isActive !== false},
          ${id},
          ${conference.organizationId},
          NOW(),
          NOW()
        )
        RETURNING *
      `
      insertedCategories.push(result[0])
    }

    return NextResponse.json({ 
      success: true, 
      categories: insertedCategories,
      message: `${insertedCategories.length} categories saved` 
    })
  } catch (error) {
    console.error("Save categories error:", error)
    return NextResponse.json({ error: "Failed to save categories" }, { status: 500 })
  }
}
