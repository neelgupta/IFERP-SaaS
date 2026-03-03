import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

export async function PATCH(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { brandName, logoUrl, primaryColor, secondaryColor, supportEmail, contactEmail } = body

    const result = await sql`
      UPDATE "Organization"
      SET
        "brandName" = COALESCE(${brandName}, "brandName"),
        "logoUrl" = COALESCE(${logoUrl}, "logoUrl"),
        "primaryColor" = COALESCE(${primaryColor}, "primaryColor"),
        "secondaryColor" = COALESCE(${secondaryColor}, "secondaryColor"),
        "supportEmail" = COALESCE(${supportEmail}, "supportEmail"),
        "updatedAt" = NOW()
      WHERE id = ${tenant.id}
      RETURNING *
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    return NextResponse.json(result[0])
  } catch (error) {
    console.error("[v0] Error updating branding:", error)
    return NextResponse.json({ error: "Failed to update branding" }, { status: 500 })
  }
}
