import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/auth"
import crypto from "crypto"
import { sendAdminInvitationEmail } from "@/lib/email-service"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || session.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Unauthorized. Super admin access required." }, { status: 403 })
    }

    const body = await request.json()
    const {
      organizationName,
      subdomain,
      customDomain,
      supportEmail,
      status = "TRIAL",
      plan = "STARTER",
      supportTier = "TIER_2_BASIC",
      billingCycle = "MONTHLY",
      trialDays = 14,
      notes,
      selectedModules = [],
      createAdmin,
      adminEmail,
      adminFirstName,
      adminLastName,
      sendInvitation,
      isDemoOrg,
    } = body

    console.log("[v0] Creating organization:", { organizationName, subdomain, status, plan, selectedModules })

    // Validate required fields
    if (!organizationName || !subdomain || !supportEmail) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!selectedModules || !Array.isArray(selectedModules) || selectedModules.length === 0) {
      return NextResponse.json({ error: "At least one module must be selected" }, { status: 400 })
    }

    // Validate subdomain format
    if (!/^[a-z0-9-]{3,}$/.test(subdomain)) {
      return NextResponse.json({ error: "Invalid subdomain format" }, { status: 400 })
    }

    const existingOrg = await sql`
      SELECT id FROM "Organization" WHERE subdomain = ${subdomain} LIMIT 1
    `

    if (existingOrg.length > 0) {
      return NextResponse.json({ error: "Subdomain already taken" }, { status: 409 })
    }

    // If creating admin, validate admin fields
    if (createAdmin) {
      if (!adminEmail) {
        return NextResponse.json({ error: "Admin email is required" }, { status: 400 })
      }

      // Check if email exists
      const existingUser = await sql`
        SELECT id FROM "User" WHERE email = ${adminEmail} LIMIT 1
      `

      if (existingUser.length > 0) {
        return NextResponse.json({ error: "Admin email already in use" }, { status: 409 })
      }
    }

    // Calculate dates
    const now = new Date()
    const trialEndDate = status === "TRIAL" ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000) : null
    const subscriptionStartDate = status === "ACTIVE" ? now : null

    const generateId = () => crypto.randomUUID()
    const generateVerificationToken = () => `cms-verify-${crypto.randomUUID().replace(/-/g, "").substring(0, 16)}`

    const orgId = generateId()

    const featuresArray = isDemoOrg
      ? ["submissions", "reviews", "payments", "demo"]
      : ["submissions", "reviews", "payments"]

    console.log("[v0] Inserting organization with id:", orgId)

    try {
      await sql`
        INSERT INTO "Organization" (
          "id",
          "name",
          "slug",
          "brandName",
          "subdomain",
          "primaryDomain",
          "supportEmail",
          "status",
          "subscriptionPlan",
          "billingCycle",
          "trialStartDate",
          "trialEndDate",
          "subscriptionStartDate",
          "subscribedModules",
          "features",
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${orgId},
          ${organizationName},
          ${subdomain},
          ${organizationName},
          ${subdomain},
          ${customDomain || null},
          ${supportEmail},
          CAST(${status} AS "OrgStatus"),
          CAST(${plan} AS "SubscriptionPlan"),
          CAST(${billingCycle} AS "BillingCycle"),
          ${status === "TRIAL" ? now.toISOString() : null}::timestamp,
          ${trialEndDate ? trialEndDate.toISOString() : null}::timestamp,
          ${subscriptionStartDate ? subscriptionStartDate.toISOString() : null}::timestamp,
          ${selectedModules}::text[],
          ${JSON.stringify(featuresArray)}::jsonb,
          NOW(),
          NOW()
        )
      `
      console.log("[v0] Organization inserted successfully")
    } catch (orgError) {
      console.error("[v0] Organization insert error:", orgError)
      throw orgError
    }

    let customDomainStatus = null
    if (customDomain) {
      const domainParts = customDomain.split(".")
      const baseDomain = domainParts.length >= 2 ? domainParts.slice(-2).join(".") : customDomain
      const verificationToken = generateVerificationToken()

      console.log("[v0] Inserting custom domain:", customDomain)
      await sql`
        INSERT INTO "CustomDomain" (
          "id",
          "organizationId",
          "domain",
          "baseDomain",
          "verificationToken",
          "verified",
          "status",
          "isPrimary",
          "sslStatus",
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${generateId()},
          ${orgId},
          ${customDomain},
          ${baseDomain},
          ${verificationToken},
          FALSE,
          'PENDING',
          TRUE,
          'PENDING',
          NOW(),
          NOW()
        )
      `
      customDomainStatus = "PENDING_VERIFICATION"
    }

    let adminUserId = null
    if (createAdmin && adminEmail) {
      adminUserId = generateId()
      console.log("[v0] Inserting admin user:", adminEmail)

      await sql`
        INSERT INTO "User" (
          "id",
          "organizationId",
          "email",
          "firstName",
          "lastName",
          "role",
          "isEmailVerified",
          "isActive",
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${adminUserId},
          ${orgId},
          ${adminEmail},
          ${adminFirstName || "Admin"},
          ${adminLastName || "User"},
          CAST('ADMIN' AS "UserRole"),
          TRUE,
          TRUE,
          NOW(),
          NOW()
        )
      `
    }

    const { getPlatformModule } = await import("@/lib/data/platform-modules")
    for (const moduleId of selectedModules) {
      const module = getPlatformModule(moduleId)
      if (module) {
        console.log("[v0] Inserting module subscription:", module.id)

        const settingsJson = JSON.stringify({ monthlyPrice: module.price, currency: "USD" })
        await sql`
          INSERT INTO "ModuleSubscription" (
            "id",
            "organizationId",
            "moduleId",
            "moduleName",
            "isEnabled",
            "enabledAt",
            "settings",
            "createdAt",
            "updatedAt"
          ) VALUES (
            ${generateId()},
            ${orgId},
            ${module.id},
            ${module.name},
            TRUE,
            NOW(),
            ${settingsJson}::jsonb,
            NOW(),
            NOW()
          )
        `
      }
    }

    const emailTemplates = [
      {
        name: "welcome_email",
        subject: "Welcome to {{organizationName}}",
        htmlContent: "<p>Welcome to our platform!</p>",
        variables: ["organizationName", "userName"],
      },
      {
        name: "submission_confirmation",
        subject: "Submission Received - {{submissionId}}",
        htmlContent: "<p>Your submission has been received and is under review.</p>",
        variables: ["submissionId", "conferenceName"],
      },
    ]

    for (const template of emailTemplates) {
      console.log("[v0] Inserting email template:", template.name)

      const variablesJson = JSON.stringify(template.variables)
      await sql`
        INSERT INTO "EmailTemplate" (
          "id",
          "organizationId",
          "name",
          "slug",
          "subject",
          "htmlContent",
          "variables",
          "isActive",
          "createdAt",
          "updatedAt"
        ) VALUES (
          ${generateId()},
          ${orgId},
          ${template.name},
          ${template.name.toLowerCase().replace(/_/g, "-")},
          ${template.subject},
          ${template.htmlContent},
          ${variablesJson}::jsonb,
          TRUE,
          NOW(),
          NOW()
        )
      `
    }

    if (selectedModules.includes("module-cms")) {
      const paymentGateways = [
        { gateway: "stripe", currencies: ["USD"] },
        { gateway: "razorpay", currencies: ["INR"] },
      ]

      for (const gw of paymentGateways) {
        console.log("[v0] Inserting payment gateway:", gw.gateway)

        const currenciesJson = JSON.stringify(gw.currencies)
        await sql`
          INSERT INTO "PaymentGatewayConfig" (
            "id",
            "organizationId",
            "gateway",
            "supportedCurrencies",
            "isEnabled",
            "isDefault",
            "testMode",
            "createdAt",
            "updatedAt"
          ) VALUES (
            ${generateId()},
            ${orgId},
            ${gw.gateway},
            ${currenciesJson}::jsonb,
            FALSE,
            ${gw.gateway === "stripe"},
            TRUE,
            NOW(),
            NOW()
          )
        `
      }
    }

    console.log("[v0] Inserting tax config")
    await sql`
      INSERT INTO "TaxConfig" (
        "id",
        "organizationId",
        "country",
        "rate",
        "name",
        "isActive",
        "isDefault",
        "createdAt",
        "updatedAt"
      ) VALUES (
        ${generateId()},
        ${orgId},
        'US',
        0,
        'Tax',
        FALSE,
        TRUE,
        NOW(),
        NOW()
      )
    `

    let invitationSent = false
    let invitationError: string | undefined

    if (sendInvitation && createAdmin && adminEmail) {
      try {
        const emailResult = await sendAdminInvitationEmail({
          adminEmail,
          adminFirstName: adminFirstName || "Admin",
          adminLastName: adminLastName || "User",
          organizationName,
          subdomain,
          supportEmail,
        })

        invitationSent = emailResult.success
        invitationError = emailResult.error

        if (!emailResult.success) {
          console.error("[v0] Failed to send invitation email:", emailResult.error)
        }
      } catch (error) {
        console.error("[v0] Error sending invitation email:", error)
        invitationError = error instanceof Error ? error.message : "Unknown error"
      }
    }

    console.log("[v0] Organization creation completed successfully:", orgId)

    return NextResponse.json({
      success: true,
      organizationId: orgId,
      subdomain,
      customDomain: customDomain || null,
      customDomainStatus,
      adminUserId: adminUserId || null,
      invitationSent,
      invitationError,
      message: customDomain
        ? "Organization created successfully. Custom domain requires DNS verification."
        : "Organization created successfully",
    })
  } catch (error) {
    console.error("[v0] Super admin org creation error:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error("[v0] Error details:", errorMessage)
    console.error("[v0] Error stack:", errorStack)
    return NextResponse.json(
      {
        error: "Failed to create organization",
        details: errorMessage,
        stack: process.env.NODE_ENV === "development" ? errorStack : undefined,
      },
      { status: 500 },
    )
  }
}
