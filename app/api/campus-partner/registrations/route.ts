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
    const conferenceId = searchParams.get("conferenceId")

    if (!prisma) {
      // Demo mode - return mock data
      return NextResponse.json({
        registrations: [
          {
            id: "reg_1",
            participantType: "faculty",
            participantName: "Dr. John Smith",
            conferenceName: "ICAET 2025",
            originalPrice: 150,
            discountedPrice: 135,
            discountApplied: 10,
            status: "confirmed",
            registeredAt: new Date().toISOString(),
          },
        ],
      })
    }

    const campusPartner = await prisma.campusPartner.findFirst({
      where: { organizationId: tenant.id },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found" }, { status: 404 })
    }

    const where: any = {
      campusPartnerId: campusPartner.id,
    }

    if (conferenceId) {
      where.conferenceId = conferenceId
    }

    const registrations = await prisma.conferenceRegistration.findMany({
      where,
      include: {
        conference: {
          select: {
            id: true,
            name: true,
            shortName: true,
            startDate: true,
          },
        },
        faculty: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            program: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ registrations })
  } catch (error) {
    console.error("[v0] Get registrations error:", error)
    return NextResponse.json({ error: "Failed to fetch registrations" }, { status: 500 })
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
    const { conferenceId, participantType, participantId, originalPrice, discountedPrice, discountApplied } = body

    if (!conferenceId || !participantType || !participantId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode - return mock success
      return NextResponse.json({
        success: true,
        registration: {
          id: `reg_${Date.now()}`,
          conferenceId,
          participantType,
          participantId,
          originalPrice,
          discountedPrice,
          discountApplied,
          status: "confirmed",
        },
      })
    }

    const campusPartner = await prisma.campusPartner.findFirst({
      where: { organizationId: tenant.id },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found" }, { status: 404 })
    }

    // Check if participant is already registered
    const existingRegistration = await prisma.conferenceRegistration.findFirst({
      where: {
        conferenceId,
        campusPartnerId: campusPartner.id,
        OR: [
          { facultyId: participantType === "faculty" ? participantId : undefined },
          { studentId: participantType === "student" ? participantId : undefined },
        ],
      },
    })

    if (existingRegistration) {
      return NextResponse.json({ error: "Participant is already registered for this conference" }, { status: 400 })
    }

    // Consume discount benefit if discount was applied
    if (discountApplied > 0) {
      const benefitUsage = await prisma.benefitUsage.findFirst({
        where: {
          campusPartnerId: campusPartner.id,
          benefitType: "CONFERENCE_DISCOUNTS",
        },
      })

      if (benefitUsage && benefitUsage.remaining > 0) {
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
            actionType: "CONFERENCE_DISCOUNT",
            resourceId: conferenceId,
            description: `Conference discount applied: ${discountApplied}% off for ${participantType}`,
            usedById: session.id,
          },
        })
      }
    }

    // Create the registration
    const registration = await prisma.conferenceRegistration.create({
      data: {
        conferenceId,
        campusPartnerId: campusPartner.id,
        facultyId: participantType === "faculty" ? participantId : null,
        studentId: participantType === "student" ? participantId : null,
        benefitUsed: discountApplied > 0,
        passGenerated: false,
      },
    })

    return NextResponse.json({
      success: true,
      registration: {
        id: registration.id,
        conferenceId,
        participantType,
        participantId,
        originalPrice,
        discountedPrice,
        discountApplied,
        status: "confirmed",
      },
    })
  } catch (error) {
    console.error("[v0] Create registration error:", error)
    return NextResponse.json({ error: "Failed to create registration" }, { status: 500 })
  }
}
