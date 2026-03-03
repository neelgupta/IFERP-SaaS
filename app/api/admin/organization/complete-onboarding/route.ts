import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function POST() {
  try {
    const session = await getSession()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Onboarding completion is inferred from brandName being set.
    // Ensure updatedAt is touched so downstream caches know something changed.
    await sql`
      UPDATE "Organization"
      SET "updatedAt" = NOW()
      WHERE id = ${session.user.organizationId}
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to complete onboarding:", error)
    return NextResponse.json({ error: "Failed to complete onboarding" }, { status: 500 })
  }
}
