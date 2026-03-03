import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"
import { decrypt } from "@/lib/encryption"

export async function POST(request: NextRequest) {
  try {
    if (DEMO_MODE) {
      const cookieStore = await cookies()
      const demoRole = cookieStore.get("demo_role")?.value

      if (!demoRole || !["admin", "superadmin"].includes(demoRole)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 1000))

      return NextResponse.json({
        success: true,
        message: "SendGrid API key verified (Demo Mode)",
        email: "demo@iferp.org",
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const result = await sql`
      SELECT "sendgridApiKeyEncrypted" 
      FROM organization_email_configs
      WHERE "organizationId" = ${tenant.id}
        AND purpose = 'newsletter'
      LIMIT 1
    `

    const emailConfig = result[0]

    if (!emailConfig?.sendgridApiKeyEncrypted) {
      return NextResponse.json(
        {
          success: false,
          error: "No API key configured. Please save your API key in settings first.",
        },
        { status: 400 },
      )
    }

    const apiKey = decrypt(emailConfig.sendgridApiKeyEncrypted)

    const response = await fetch("https://api.sendgrid.com/v3/user/profile", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    })

    if (response.ok) {
      const profile = await response.json()

      await sql`
        UPDATE organization_email_configs
        SET "isVerified" = true, "updatedAt" = NOW()
        WHERE "organizationId" = ${tenant.id} AND purpose = 'newsletter'
      `

      return NextResponse.json({
        success: true,
        message: "SendGrid API key verified",
        email: profile.email,
      })
    } else {
      const error = await response.json()

      await sql`
        UPDATE organization_email_configs
        SET "isVerified" = false, "updatedAt" = NOW()
        WHERE "organizationId" = ${tenant.id} AND purpose = 'newsletter'
      `

      return NextResponse.json({
        success: false,
        error: error.errors?.[0]?.message || "Invalid API key",
      })
    }
  } catch (error) {
    console.error("[v0] SendGrid test error:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to verify SendGrid API key",
    })
  }
}
