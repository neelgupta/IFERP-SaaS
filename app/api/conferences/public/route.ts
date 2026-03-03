import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: Request) {
  try {
    const tenant = await getTenantFromRequest(request)
    const { searchParams } = new URL(request.url)

    const status = searchParams.get("status")
    const upcoming = searchParams.get("upcoming") === "true"
    const visibleToCampusPartners = searchParams.get("visibleToCampusPartners") === "true"

    if (!prisma) {
      // Demo mode mock data
      const mockConferences = [
        {
          id: "conf-1",
          name: "International AI Conference 2025",
          shortName: "IAI 2025",
          description: "Premier conference on Artificial Intelligence",
          startDate: new Date("2025-09-15"),
          endDate: new Date("2025-09-18"),
          location: "Singapore",
          submissionDeadline: new Date("2025-07-01"),
          registrationDeadline: new Date("2025-08-15"),
          status: "ACTIVE",
          visibleToCampusPartners: true,
          campusPartnerDiscount: 15,
          tracks: [
            { id: "track-1", name: "Machine Learning", isActive: true },
            { id: "track-2", name: "Computer Vision", isActive: true },
          ],
        },
        {
          id: "conf-2",
          name: "Global Education Summit 2025",
          shortName: "GES 2025",
          description: "Shaping the future of education",
          startDate: new Date("2025-10-20"),
          endDate: new Date("2025-10-22"),
          location: "Dubai, UAE",
          submissionDeadline: new Date("2025-08-01"),
          registrationDeadline: new Date("2025-09-20"),
          status: "ACTIVE",
          visibleToCampusPartners: true,
          campusPartnerDiscount: 20,
          tracks: [
            { id: "track-3", name: "Pedagogy", isActive: true },
            { id: "track-4", name: "Educational Technology", isActive: true },
          ],
        },
      ]
      return NextResponse.json({ conferences: mockConferences })
    }

    const where: any = {
      organizationId: tenant.id,
      isDeleted: false,
    }

    if (status) {
      where.status = status
    }

    if (visibleToCampusPartners) {
      where.visibleToCampusPartners = true
    }

    if (upcoming) {
      where.startDate = { gte: new Date() }
    }

    const conferences = await prisma.conference.findMany({
      where,
      include: {
        tracks: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { startDate: "asc" },
    })

    return NextResponse.json({ conferences })
  } catch (error) {
    console.error("[v0] Public conferences error:", error)
    return NextResponse.json({ error: "Failed to fetch conferences" }, { status: 500 })
  }
}
