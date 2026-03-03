import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getRequestContext } from "@/lib/api-helpers"
import { getBenefitUsageHistory } from "@/lib/campus-partner/benefit-tracking"
import type { BenefitType } from "@/lib/campus-partner/types"

export async function GET(request: Request) {
  try {
    const { session, tenant } = await getRequestContext(request)
    const { searchParams } = new URL(request.url)

    const benefitType = searchParams.get("benefitType") as BenefitType | null
    const facultyId = searchParams.get("facultyId") || undefined
    const studentId = searchParams.get("studentId") || undefined
    const limit = searchParams.get("limit") ? Number.parseInt(searchParams.get("limit")!) : 50

    if (!prisma) {
      // Demo mode
      return NextResponse.json({ history: [] })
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

    const history = await getBenefitUsageHistory(campusPartner.id, {
      benefitType: benefitType || undefined,
      facultyId,
      studentId,
      limit,
    })

    return NextResponse.json({ history })
  } catch (error) {
    console.error("[v0] Get benefit history error:", error)
    return NextResponse.json({ error: "Failed to fetch benefit history" }, { status: 500 })
  }
}
