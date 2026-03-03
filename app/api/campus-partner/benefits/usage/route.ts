import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant-context"
import { getBenefitUsageSummary } from "@/lib/campus-partner/benefit-tracking"

export async function GET() {
  try {
    const session = await getSession()
    const tenant = await getTenantContext()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!tenant) {
      // Demo mode fallback
      return NextResponse.json({
        benefits: [
          {
            benefitType: "ACADEMIC_EVENTS",
            allocated: 3,
            used: 1,
            remaining: 2,
            percentage: 33.33,
          },
          {
            benefitType: "PAPER_SUBMISSIONS",
            allocated: 5,
            used: 2,
            remaining: 3,
            percentage: 40,
          },
          {
            benefitType: "PLAGIARISM_CHECKS",
            allocated: 5,
            used: 2,
            remaining: 3,
            percentage: 40,
          },
        ],
      })
    }

    if (!prisma) {
      // Demo mode
      return NextResponse.json({
        benefits: [
          {
            benefitType: "ACADEMIC_EVENTS",
            allocated: 3,
            used: 1,
            remaining: 2,
            percentage: 33.33,
          },
          {
            benefitType: "PAPER_SUBMISSIONS",
            allocated: 5,
            used: 2,
            remaining: 3,
            percentage: 40,
          },
          {
            benefitType: "PLAGIARISM_CHECKS",
            allocated: 5,
            used: 2,
            remaining: 3,
            percentage: 40,
          },
        ],
      })
    }

    // Get campus partner
    const campusPartner = await prisma.campusPartner.findFirst({
      where: {
        organizationId: tenant.id,
      },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found" }, { status: 404 })
    }

    const benefits = await getBenefitUsageSummary(campusPartner.id)

    return NextResponse.json({ benefits })
  } catch (error) {
    console.error("[v0] Get benefit usage error:", error)
    return NextResponse.json({ error: "Failed to fetch benefit usage" }, { status: 500 })
  }
}
