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

    const status = searchParams.get("status")

    if (!prisma) {
      // Demo mode
      return NextResponse.json({ submissions: [] })
    }

    // until campus partner integration is complete
    const where: any = {
      organizationId: tenant.id,
    }

    if (status) {
      where.status = status
    }

    const submissions = await prisma.submission.findMany({
      where,
      include: {
        conference: {
          select: {
            name: true,
            shortName: true,
            startDate: true,
          },
        },
        track: {
          select: {
            name: true,
          },
        },
        author: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        reviews: {
          select: {
            id: true,
            status: true,
            recommendation: true,
          },
        },
      },
      orderBy: { submittedAt: "desc" },
      take: 50, // Limit results
    })

    return NextResponse.json({ submissions })
  } catch (error) {
    console.error("[v0] Get campus partner submissions error:", error)
    return NextResponse.json({ error: "Failed to fetch submissions" }, { status: 500 })
  }
}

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
    const { title, abstract, conferenceId, trackId, authorType, authorId, useBenefit } = body

    if (!title || !abstract || !conferenceId || !trackId || !authorId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode - return mock success
      return NextResponse.json({
        success: true,
        submission: {
          id: `sub_${Date.now()}`,
          title,
          status: "SUBMITTED",
          benefitUsed: useBenefit,
        },
      })
    }

    // Get campus partner for this organization
    const campusPartner = await prisma.campusPartner.findFirst({
      where: { organizationId: tenant.id },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found" }, { status: 404 })
    }

    // Check benefit availability if useBenefit is true
    if (useBenefit) {
      const benefitUsage = await prisma.benefitUsage.findFirst({
        where: {
          campusPartnerId: campusPartner.id,
          benefitType: "PAPER_SUBMISSIONS",
        },
      })

      if (!benefitUsage || benefitUsage.remaining <= 0) {
        return NextResponse.json({ error: "No paper submission benefits remaining" }, { status: 400 })
      }

      // Consume the benefit
      await prisma.benefitUsage.update({
        where: { id: benefitUsage.id },
        data: {
          used: benefitUsage.used + 1,
          remaining: benefitUsage.remaining - 1,
        },
      })

      // Record benefit usage history
      await prisma.benefitUsageHistory.create({
        data: {
          benefitUsageId: benefitUsage.id,
          actionType: "PAPER_SUBMISSION",
          description: `Paper submission: ${title}`,
          usedById: session.id,
        },
      })
    }

    // Create the submission
    const submission = await prisma.submission.create({
      data: {
        title,
        abstract,
        status: "SUBMITTED",
        submittedAt: new Date(),
        conferenceId,
        trackId,
        authorId: session.id,
        organizationId: tenant.id,
        // Store benefit usage flag in metadata or a custom field
      },
    })

    return NextResponse.json({
      success: true,
      submission: {
        id: submission.id,
        title: submission.title,
        status: submission.status,
        benefitUsed: useBenefit,
      },
    })
  } catch (error) {
    console.error("[v0] Create submission error:", error)
    return NextResponse.json({ error: "Failed to create submission" }, { status: 500 })
  }
}
