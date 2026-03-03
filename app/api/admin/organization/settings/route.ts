import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Fetch organization settings
    const org = await prisma.organization.findUnique({
      where: { id: tenant.id },
      select: {
        id: true,
        name: true,
        description: true,
        timezone: true,
        locale: true,
        defaultCurrency: true,
        ssoEnabled: true,
        twoFactorRequired: true,
        sessionTimeout: true,
        maxLoginAttempts: true,
        requireEmailVerification: true,
        ipWhitelist: true,
        supportEmail: true,
        contactEmail: true,
      },
    })

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    return NextResponse.json(org)
  } catch (error) {
    console.error("[v0] Error fetching organization settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const {
      name,
      description,
      timezone,
      locale,
      defaultCurrency,
      ssoEnabled,
      twoFactorRequired,
      sessionTimeout,
      maxLoginAttempts,
      requireEmailVerification,
      ipWhitelist,
      supportEmail,
      contactEmail,
    } = body

    // Validate inputs
    if (sessionTimeout && (sessionTimeout < 1 || sessionTimeout > 90)) {
      return NextResponse.json({ error: "Session timeout must be between 1 and 90 days" }, { status: 400 })
    }

    if (maxLoginAttempts && (maxLoginAttempts < 3 || maxLoginAttempts > 10)) {
      return NextResponse.json({ error: "Max login attempts must be between 3 and 10" }, { status: 400 })
    }

    // Update organization
    const updatedOrg = await prisma.organization.update({
      where: { id: tenant.id },
      data: {
        ...(name && { name }),
        ...(description && { description }),
        ...(timezone && { timezone }),
        ...(locale && { locale }),
        ...(defaultCurrency && { defaultCurrency }),
        ...(typeof ssoEnabled === "boolean" && { ssoEnabled }),
        ...(typeof twoFactorRequired === "boolean" && { twoFactorRequired }),
        ...(sessionTimeout && { sessionTimeout }),
        ...(maxLoginAttempts && { maxLoginAttempts }),
        ...(typeof requireEmailVerification === "boolean" && { requireEmailVerification }),
        ...(ipWhitelist && { ipWhitelist }),
        ...(supportEmail && { supportEmail }),
        ...(contactEmail && { contactEmail }),
      },
      select: {
        id: true,
        name: true,
        description: true,
        timezone: true,
        locale: true,
        defaultCurrency: true,
        ssoEnabled: true,
        twoFactorRequired: true,
        sessionTimeout: true,
        maxLoginAttempts: true,
        requireEmailVerification: true,
        ipWhitelist: true,
        supportEmail: true,
        contactEmail: true,
      },
    })

    return NextResponse.json(updatedOrg)
  } catch (error) {
    console.error("[v0] Error updating organization settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
