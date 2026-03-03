import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "REVIEWER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const review = await prisma.review.findFirst({
      where: {
        id,
        reviewerId: session.id,
        organizationId: tenant.id,
      },
    })

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 })
    }

    if (review.status !== "PENDING") {
      return NextResponse.json({ error: "Can only decline pending reviews" }, { status: 400 })
    }

    // Update review status
    await prisma.review.update({
      where: { id },
      data: { status: "DECLINED" },
    })

    // Update reviewer workload
    await prisma.reviewerProfile.update({
      where: { userId: session.id },
      data: { currentWorkload: { decrement: 1 } },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Decline review error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
