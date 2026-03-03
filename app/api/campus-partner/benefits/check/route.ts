import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { getTenantContext } from "@/lib/tenant-context"

export async function GET(request: Request) {
  try {
    const session = await getSession()
    const tenant = await getTenantContext()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const benefitType = searchParams.get("type")
    const quantity = Number.parseInt(searchParams.get("quantity") || "1", 10)

    if (!benefitType) {
      return NextResponse.json({ error: "Benefit type is required" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode - return mock success
      return NextResponse.json({
        allowed: true,
        remaining: 10,
        requested: quantity,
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
        benefitType,
      },
    })

    if (!benefitUsage) {
      return NextResponse.json({
        allowed: false,
        remaining: 0,
        requested: quantity,
        message: "Benefit not configured for this partner",
      })
    }

    const allowed = benefitUsage.remaining >= quantity

    return NextResponse.json({
      allowed,
      remaining: benefitUsage.remaining,
      allocated: benefitUsage.allocated,
      used: benefitUsage.used,
      requested: quantity,
      message: allowed ? "Benefit available" : "Insufficient benefits remaining",
    })
  } catch (error) {
    console.error("[v0] Check benefit error:", error)
    return NextResponse.json({ error: "Failed to check benefit" }, { status: 500 })
  }
}
