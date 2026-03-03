import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant-context"

type BenefitType =
  | "PRIME_MEMBERSHIPS"
  | "ACADEMIC_EVENTS"
  | "CONFERENCE_DISCOUNTS"
  | "IFDP_SEATS"
  | "PLAGIARISM_CHECKS"
  | "RESUME_BUILDER_ACCOUNTS"
  | "OBE_WORKSHOPS"
  | "SCHOLARSHIPS"
  | "CO_HOST_OPPORTUNITIES"
  | "PAPER_SUBMISSIONS"

export async function POST(request: Request) {
  try {
    const session = await getSession()
    const tenant = await getTenantContext()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 400 })
    }

    const body = await request.json()
    const { benefitType, quantity = 1, resourceId, description } = body

    if (!benefitType) {
      return NextResponse.json({ error: "Benefit type is required" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode - return mock success
      return NextResponse.json({
        success: true,
        remaining: 5,
        message: `Successfully consumed ${quantity} ${benefitType}`,
      })
    }

    // Get campus partner for this organization
    const campusPartner = await prisma.campusPartner.findFirst({
      where: { organizationId: tenant.id },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found" }, { status: 404 })
    }

    // Find the benefit usage record
    const benefitUsage = await prisma.benefitUsage.findFirst({
      where: {
        campusPartnerId: campusPartner.id,
        benefitType: benefitType as BenefitType,
      },
    })

    if (!benefitUsage) {
      return NextResponse.json({ error: "Benefit not found" }, { status: 404 })
    }

    if (benefitUsage.remaining < quantity) {
      return NextResponse.json(
        {
          error: "Insufficient benefits",
          remaining: benefitUsage.remaining,
          requested: quantity,
        },
        { status: 400 },
      )
    }

    // Update benefit usage
    const updatedBenefit = await prisma.benefitUsage.update({
      where: { id: benefitUsage.id },
      data: {
        used: benefitUsage.used + quantity,
        remaining: benefitUsage.remaining - quantity,
      },
    })

    // Record usage history
    await prisma.benefitUsageHistory.create({
      data: {
        benefitUsageId: benefitUsage.id,
        actionType: benefitType,
        resourceId: resourceId || null,
        description: description || `Consumed ${quantity} ${benefitType}`,
        usedById: session.id,
      },
    })

    return NextResponse.json({
      success: true,
      benefitType,
      used: updatedBenefit.used,
      remaining: updatedBenefit.remaining,
      allocated: updatedBenefit.allocated,
    })
  } catch (error) {
    console.error("[v0] Consume benefit error:", error)
    return NextResponse.json({ error: "Failed to consume benefit" }, { status: 500 })
  }
}
