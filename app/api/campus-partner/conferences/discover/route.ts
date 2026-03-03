import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getTenantContext } from "@/lib/tenant-context"
import { getSession } from "@/lib/auth"

export async function GET(request: Request) {
  try {
    const session = await getSession()
    const tenant = await getTenantContext()

    // Get campus partner from session
    const campusPartner = await prisma?.campusPartner.findFirst({
      where: {
        organizationId: tenant.id,
        // Link through user if needed
      },
    })

    if (!prisma) {
      // Demo mode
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
          campusPartnerDiscount: 15,
          tracks: [
            { id: "track-1", name: "Machine Learning" },
            { id: "track-2", name: "Computer Vision" },
          ],
          registeredCount: 0,
          submissionsCount: 0,
        },
      ]
      return NextResponse.json({ conferences: mockConferences })
    }

    // Fetch conferences - currently showing all active conferences
    const conferences = await prisma.conference.findMany({
      where: {
        organizationId: tenant.id,
        status: "ACTIVE",
        isDeleted: false,
      },
      include: {
        tracks: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { startDate: "asc" },
    })

    // Transform to include mock summary data until integration is complete
    const transformedConferences = conferences.map((conf) => ({
      ...conf,
      registeredCount: 0,
      submissionsCount: 0,
      campusPartnerDiscount: null,
    }))

    return NextResponse.json({ conferences: transformedConferences })
  } catch (error) {
    console.error("[v0] Campus partner conferences discover error:", error)
    return NextResponse.json({ error: "Failed to fetch conferences" }, { status: 500 })
  }
}
