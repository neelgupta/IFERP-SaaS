import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { getPrice, getPricingZone } from "@/lib/campus-partner/pricing"
import type { CampusPlan } from "@/lib/campus-partner/types"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log("[v0] campus-partner/applications: Request body:", body)

    const {
      institutionName,
      institutionType,
      contactPersonName,
      contactPersonDesignation,
      email,
      phone,
      country,
      state,
      plan,
      isTrial,
    } = body

    // Validation
    if (
      !institutionName ||
      !institutionType ||
      !contactPersonName ||
      !contactPersonDesignation ||
      !email ||
      !phone ||
      !country ||
      !state ||
      !plan
    ) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    const tenant = await getTenantFromRequest(request)
    console.log("[v0] campus-partner/applications: Tenant:", tenant.slug)

    // Calculate pricing
    const pricingZone = getPricingZone(country)
    const annualPrice = getPrice(country, plan as CampusPlan)

    console.log("[v0] campus-partner/applications: Pricing zone:", pricingZone, "Price:", annualPrice)

    // Check if email already exists for this organization
    const existing = await prisma.campusPartner.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email: email.toLowerCase(),
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: "An application with this email already exists. Please use a different email or contact support." },
        { status: 400 },
      )
    }

    // Create campus partner application
    const partner = await prisma.campusPartner.create({
      data: {
        organizationId: tenant.id,
        institutionName,
        institutionType,
        contactPersonName,
        contactPersonDesignation,
        email: email.toLowerCase(),
        phone,
        country,
        state,
        plan: plan as CampusPlan,
        pricingZone,
        annualPrice,
        status: "PENDING",
        isTrial: isTrial || false,
        appliedAt: new Date(),
        ...(isTrial && {
          trialStartDate: new Date(),
          trialEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
        }),
      },
    })

    console.log("[v0] campus-partner/applications: Partner created:", partner.id)

    // TODO: Send email notification to admin
    // TODO: Send confirmation email to applicant

    return NextResponse.json({
      id: partner.id,
      message: "Application submitted successfully",
    })
  } catch (error) {
    console.error("[v0] campus-partner/applications: Error:", error)
    return NextResponse.json({ error: "Failed to submit application" }, { status: 500 })
  }
}
