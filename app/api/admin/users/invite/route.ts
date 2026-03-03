import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { v4 as uuidv4 } from "uuid"
import { sendOnboardingEmail } from "@/lib/email"

interface InviteRequest {
  email: string
  role?: string
  firstName?: string
  lastName?: string
  hasMessagingAccess?: boolean
  hasNewsletterAccess?: boolean
}

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] POST /api/admin/users/invite: Starting")

    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      console.log("[v0] POST /api/admin/users/invite: Unauthorized - not admin")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body: InviteRequest = await request.json()
    const {
      email,
      role = "AUTHOR",
      firstName = "",
      lastName = "",
      hasMessagingAccess = true,
      hasNewsletterAccess = false,
    } = body

    console.log("[v0] Invite request - email:", email, "role:", role)

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const organizationId = session.organizationId

    // Check if user already exists
    const existingUsers = await sql`
      SELECT id FROM "User" 
      WHERE "organizationId" = ${organizationId} AND email = ${email}
    `

    if (existingUsers.length > 0) {
      return NextResponse.json({ error: "User already exists in this organization" }, { status: 409 })
    }

    const roleUpper = role.toUpperCase()
    let dbRole: string
    switch (roleUpper) {
      case "ADMIN":
        dbRole = "ADMIN"
        break
      case "REVIEWER":
        dbRole = "REVIEWER"
        break
      case "EDITORIAL":
        dbRole = "EDITORIAL"
        break
      case "EVENT_OPS":
      case "EVENT_MANAGER":
        dbRole = "EVENT_MANAGER"
        break
      case "SALES":
      case "SALES_TEAM":
        dbRole = "SALES_TEAM"
        break
      default:
        dbRole = "AUTHOR"
    }

    const invitationToken = uuidv4()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    const userId = uuidv4()

    console.log("[v0] Creating user with role:", dbRole, "for email:", email, "userId:", userId)

    try {
      await sql`
        INSERT INTO "User" (
          id, 
          email, 
          "organizationId", 
          role, 
          "firstName",
          "lastName",
          "isActive",
          "isEmailVerified",
          "invitationToken",
          "invitationExpiresAt",
          "hasMessagingAccess",
          "hasNewsletterAccess",
          "invitedBy",
          "invitedAt",
          "createdAt", 
          "updatedAt"
        )
        VALUES (
          ${userId},
          ${email},
          ${organizationId},
          ${dbRole}::"UserRole",
          ${firstName},
          ${lastName},
          false,
          false,
          ${invitationToken},
          ${expiresAt},
          ${hasMessagingAccess},
          ${hasNewsletterAccess},
          ${session.email},
          NOW(),
          NOW(),
          NOW()
        )
      `
      console.log("[v0] User created successfully:", userId)
    } catch (insertError) {
      console.error("[v0] Insert error:", insertError)
      throw insertError
    }

    console.log("[v0] User invitation created:", userId)

    // Get organization name and domain
    const orgs = await sql`
      SELECT "brandName", name, "primaryDomain", domain, subdomain FROM "Organization" WHERE id = ${organizationId}
    `
    const organization = orgs[0]

    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    try {
      // Delete existing OTPs for this email
      await sql`DELETE FROM "OTPCode" WHERE email = ${email}`

      await sql`
        INSERT INTO "OTPCode" (id, email, "userId", code, type, "expiresAt", "createdAt")
        VALUES (gen_random_uuid(), ${email}, ${userId}, ${otp}, 'sales_team_onboarding', ${otpExpiresAt}, NOW())
      `
      console.log("[v0] OTP created for:", email)
    } catch (otpError) {
      console.error("[v0] Failed to create OTP:", otpError)
      // Continue - user is created, they can request OTP later
    }

    // Send the onboarding email
    try {
      await sendOnboardingEmail({
        email,
        firstName: firstName || "User",
        otp,
        organizationName: organization?.brandName || organization?.name || "IFERP",
        organizationId, // Pass organizationId so email can look up domain
        role: dbRole,
      })
      console.log("[v0] Invitation email sent to:", email)
    } catch (emailError) {
      console.error("[v0] Failed to send invitation email:", emailError)
      // Still return success - user is created, they can use resend
    }

    return NextResponse.json({
      user: { id: userId, email, role: dbRole },
      invitationUrl: `${process.env.NEXT_PUBLIC_APP_URL}/auth/accept-invitation?token=${invitationToken}`,
      message: "Invitation sent successfully",
    })
  } catch (error) {
    console.error("[v0] Error in POST /api/admin/users/invite:", error)
    return NextResponse.json({ error: "Failed to send invitation" }, { status: 500 })
  }
}
