import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getTenantId } from "@/lib/tenant-context"

const sql = neon(process.env.DATABASE_URL!)

// GET - List registration categories for a conference
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const conferenceId = searchParams.get("conferenceId")

    if (!conferenceId) {
      return NextResponse.json({ error: "Conference ID is required" }, { status: 400 })
    }

    const categories = await sql`
      SELECT 
        id,
        name,
        slug,
        description,
        price,
        currency,
        "isGroupCategory",
        "minGroupSize",
        "maxGroupSize",
        "perPersonPrice",
        "applicableFor",
        "sortOrder",
        "isActive"
      FROM "RegistrationCategory"
      WHERE "conferenceId" = ${conferenceId}
        AND "isActive" = true
      ORDER BY "sortOrder" ASC, name ASC
    `

    return NextResponse.json({ categories })
  } catch (error) {
    console.error("Error fetching categories:", error)
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 })
  }
}

// POST - Create a new registration category (admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantId()
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    const body = await request.json()
    const {
      conferenceId,
      name,
      slug,
      description,
      price,
      currency = "INR",
      isGroupCategory = false,
      minGroupSize = 1,
      maxGroupSize,
      perPersonPrice,
      applicableFor = "all",
      sortOrder = 0,
    } = body

    if (!conferenceId || !name || !slug || price === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const id = `cat-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`

    const [category] = await sql`
      INSERT INTO "RegistrationCategory" (
        id,
        "organizationId",
        "conferenceId",
        name,
        slug,
        description,
        price,
        currency,
        "isGroupCategory",
        "minGroupSize",
        "maxGroupSize",
        "perPersonPrice",
        "applicableFor",
        "sortOrder",
        "isActive",
        "createdAt",
        "updatedAt"
      ) VALUES (
        ${id},
        ${tenant.id},
        ${conferenceId},
        ${name},
        ${slug},
        ${description || null},
        ${price},
        ${currency},
        ${isGroupCategory},
        ${minGroupSize},
        ${maxGroupSize || null},
        ${perPersonPrice || null},
        ${applicableFor},
        ${sortOrder},
        true,
        NOW(),
        NOW()
      )
      RETURNING *
    `

    return NextResponse.json({ category }, { status: 201 })
  } catch (error) {
    console.error("Error creating category:", error)
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 })
  }
}
