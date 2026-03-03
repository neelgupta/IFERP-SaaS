import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { sendOnboardingEmail } from "@/lib/email"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[v0] POST /api/admin/users/[id]/resend-invite: Starting for id:", params.id)

    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const users = await sql`
      SELECT id, email, "firstName", "lastName", role, "hasMessagingAccess", "hasNewsletterAccess"
      FROM "User"
      WHERE id = ${params.id} AND "organizationId" = ${session.organizationId}
    `

    if (users.length === 0) {
      console.log("[v0] User not found for id:", params.id)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = users[0]
    console.log("[v0] Found user:", user.email)

    // Get organization name
    const orgs = await sql`
      SELECT "brandName", name, "primaryDomain", domain, subdomain FROM "Organization" WHERE id = ${session.organizationId}
    `
    const organization = orgs[0]

    // Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now

    // Delete any existing OTPs for this email
    await sql`DELETE FROM "OTPCode" WHERE email = ${user.email}`

    // Insert new OTP - using plain text type instead of enum cast
    await sql`
      INSERT INTO "OTPCode" (id, email, code, type, "expiresAt", "createdAt")
      VALUES (
        gen_random_uuid(),
        ${user.email},
        ${otp},
        'sales_team_onboarding',
        ${expiresAt.toISOString()},
        NOW()
      )
    `
    console.log("[v0] OTP created for:", user.email)

    // Send the onboarding email
    await sendOnboardingEmail({
      email: user.email,
      firstName: user.firstName || "User",
      otp,
      organizationName: organization?.brandName || organization?.name || "IFERP",
      organizationId: session.organizationId, // Pass organizationId so email can look up domain
      role: user.role,
    })

    console.log("[v0] Invitation resent successfully to:", user.email)
    return NextResponse.json({
      message: "Invitation resent successfully. A new verification code has been sent.",
    })
  } catch (error) {
    console.error("[v0] Error resending invite:", error)
    return NextResponse.json({ error: "Failed to resend invitation" }, { status: 500 })
  }
}
