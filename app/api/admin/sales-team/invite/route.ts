import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { createOTP } from "@/lib/auth"
import { sendSalesTeamInviteEmail } from "@/lib/email-service"

interface SalesTeamInviteRequest {
  email: string
  firstName: string
  lastName: string
  role: "SALES_EXECUTIVE" | "SALES_MANAGER"
  hasMessagingAccess: boolean
  hasNewsletterAccess: boolean
  hasWhatsAppAccess: boolean
  hasBroadcastAccess: boolean
}

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] POST /api/admin/sales-team/invite: Starting")

    if (DEMO_MODE) {
      const body: SalesTeamInviteRequest = await request.json()
      const { email, firstName, lastName, role, hasMessagingAccess, hasNewsletterAccess } = body

      if (!email || !firstName || !lastName || !role) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
      }

      return NextResponse.json({
        user: {
          id: `demo-${Date.now()}`,
          email,
          firstName,
          lastName,
          role: "SALES_TEAM",
          isActive: false,
          hasMessagingAccess,
          hasNewsletterAccess,
        },
        message: "Invitation sent successfully (demo mode). Member will receive a verification code via email.",
        success: true,
        demo: true,
      })
    }

    const session = await getSession()
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body: SalesTeamInviteRequest = await request.json()
    const { email, firstName, lastName, role, hasMessagingAccess, hasNewsletterAccess, hasWhatsAppAccess, hasBroadcastAccess } = body

    if (!email || !firstName || !lastName || !role) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!hasMessagingAccess && !hasNewsletterAccess && !hasWhatsAppAccess && !hasBroadcastAccess) {
      return NextResponse.json({ error: "At least one feature access must be selected" }, { status: 400 })
    }

    const organizationId = session.organizationId

    // Check if user already exists using Neon SQL
    const existingUsers = await sql`
      SELECT id, role, "hasMessagingAccess", "hasNewsletterAccess", "isActive" 
      FROM "User" 
      WHERE "organizationId" = ${organizationId} AND email = ${email}
      LIMIT 1
    `

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0]

      if (!existingUser.hasMessagingAccess && !existingUser.hasNewsletterAccess && !existingUser.hasWhatsAppAccess && !existingUser.hasBroadcastAccess) {
        // Update existing user to grant access
        const updatedUsers = await sql`
          UPDATE "User" 
          SET 
            "hasMessagingAccess" = ${hasMessagingAccess},
            "hasNewsletterAccess" = ${hasNewsletterAccess},
            "hasWhatsAppAccess" = ${hasWhatsAppAccess},
            "hasBroadcastAccess" = ${hasBroadcastAccess},
            "updatedAt" = NOW()
          WHERE id = ${existingUser.id}
          RETURNING *
        `

        // Create SalesTeamMember record if it doesn't exist
        const displayName = `${firstName} ${lastName}`.trim()
        await sql`
          INSERT INTO "SalesTeamMember" (
            "organizationId", "userId", role, "isActive", "displayName", "email", "createdBy"
          ) VALUES (
            ${organizationId}, ${existingUser.id}, ${role}, true, ${displayName}, ${email}, ${session.id}
          )
          ON CONFLICT ("userId") DO UPDATE SET
            role = ${role},
            "isActive" = true,
            "displayName" = ${displayName},
            "updatedAt" = NOW()
        `

        return NextResponse.json({
          user: updatedUsers[0],
          message: "User access updated successfully.",
          success: true,
          updated: true,
        })
      }

      return NextResponse.json(
        { error: "User already exists in this organization with messaging access" },
        { status: 409 },
      )
    }

    // Get organization name for email
    const orgs = await sql`
      SELECT "brandName", name FROM "Organization" WHERE id = ${organizationId} LIMIT 1
    `
    const organization = orgs[0]

    console.log("[v0] Creating sales team user for:", email)

    // Create user using Neon SQL
    const newUsers = await sql`
      INSERT INTO "User" (
        "organizationId", email, "firstName", "lastName", role, "isActive",
        "hasMessagingAccess", "hasNewsletterAccess", "hasWhatsAppAccess", "hasBroadcastAccess", "invitedBy", "invitedAt"
) VALUES (
        ${organizationId}, ${email}, ${firstName}, ${lastName}, 'SALES_EXECUTIVE', true,
        ${hasMessagingAccess}, ${hasNewsletterAccess}, ${hasWhatsAppAccess}, ${hasBroadcastAccess}, ${session.id}, NOW()
      )
      RETURNING *
    `

    const user = newUsers[0]
    console.log("[v0] Sales team user created:", user.id)

    // Also create SalesTeamMember record
    const displayName = `${firstName} ${lastName}`.trim()
    await sql`
      INSERT INTO "SalesTeamMember" (
        "organizationId", "userId", role, "isActive", "displayName", "email", "createdBy"
      ) VALUES (
        ${organizationId}, ${user.id}, ${role}, false, ${displayName}, ${email}, ${session.id}
      )
    `

    console.log("[v0] Generating OTP for sales team onboarding")
    let otp: string
    try {
      otp = await createOTP(email, "sales_team_onboarding")
      console.log("[v0] OTP generated successfully for:", email)
    } catch (otpError) {
      console.error("[v0] Failed to create OTP:", otpError)
      return NextResponse.json(
        {
          error: `User created but failed to generate verification code: ${otpError instanceof Error ? otpError.message : "Unknown error"}`,
          userId: user.id,
        },
        { status: 500 },
      )
    }

    console.log("[v0] Sending onboarding email via SMTP to:", email)
    const emailResult = await sendSalesTeamInviteEmail({
      email,
      firstName,
      otp,
      organizationName: organization?.brandName || organization?.name || "CMS",
      messagingAccess: hasMessagingAccess,
      newsletterAccess: hasNewsletterAccess,
      role: role === "SALES_MANAGER" ? "Sales Manager" : "Sales Executive",
    })

    console.log("[v0] Email send result:", emailResult)

    if (!emailResult.success) {
      console.error("[v0] Email send failed:", emailResult.error)
      return NextResponse.json(
        {
          error: `User created but invitation email failed: ${emailResult.error || "Unknown email error"}. Please check SMTP configuration or try resending.`,
          userId: user.id,
          emailError: emailResult.error,
        },
        { status: 500 },
      )
    }

    console.log("[v0] Sales team invite completed successfully")

    return NextResponse.json({
      user,
      message: "Invitation sent successfully. Member will receive a verification code via email.",
      success: true,
    })
  } catch (error) {
    console.error("[v0] Error in POST /api/admin/sales-team/invite:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error("[v0] Error details:", { message: errorMessage, stack: errorStack })

    return NextResponse.json(
      {
        error: `Failed to send invitation: ${errorMessage}`,
        details: process.env.NODE_ENV !== "production" ? errorStack : undefined,
      },
      { status: 500 },
    )
  }
}
