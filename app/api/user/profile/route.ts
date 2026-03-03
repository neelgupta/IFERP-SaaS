import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch user from database using Neon SQL
    const userResult = await sql`
      SELECT 
        id, email, "firstName", "lastName", role, 
        phone, "phoneCountryCode", 
        "whatsappNumber", "whatsappCountryCode", "sameWhatsappAsPhone",
        country, affiliation, "isProfileComplete",
        "organizationId", "createdAt", "updatedAt"
      FROM "User"
      WHERE id = ${session.id}
    `

    if (userResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = userResult[0]

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Get profile error:", error)
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      firstName,
      lastName,
      phone,
      phoneCountryCode,
      whatsappNumber,
      whatsappCountryCode,
      sameWhatsappAsPhone,
      country,
    } = body

    // Update user data using Neon SQL
    const updatedUserResult = await sql`
      UPDATE "User"
      SET
        "firstName" = COALESCE(${firstName}, "firstName"),
        "lastName" = COALESCE(${lastName}, "lastName"),
        phone = COALESCE(${phone}, phone),
        "phoneCountryCode" = COALESCE(${phoneCountryCode}, "phoneCountryCode"),
        "whatsappNumber" = COALESCE(${whatsappNumber}, "whatsappNumber"),
        "whatsappCountryCode" = COALESCE(${whatsappCountryCode}, "whatsappCountryCode"),
        "sameWhatsappAsPhone" = COALESCE(${sameWhatsappAsPhone}, "sameWhatsappAsPhone"),
        country = COALESCE(${country}, country),
        "isProfileComplete" = ${!!(firstName && lastName)},
        "updatedAt" = NOW()
      WHERE id = ${session.id}
      RETURNING 
        id, email, "firstName", "lastName", role,
        phone, "phoneCountryCode",
        "whatsappNumber", "whatsappCountryCode", "sameWhatsappAsPhone",
        country, affiliation, "isProfileComplete",
        "organizationId", "createdAt", "updatedAt"
    `

    if (updatedUserResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({
      message: "Profile updated",
      user: updatedUserResult[0],
    })
  } catch (error) {
    console.error("Update profile error:", error)
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
  }
}
