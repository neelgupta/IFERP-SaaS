import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getRequestContext } from "@/lib/api-helpers"

export async function POST(request: Request, { params }: { params: { conferenceId: string } }) {
  try {
    const { session, tenant } = await getRequestContext(request)
    const { conferenceId } = params
    const body = await request.json()
    const { facultyIds, studentIds, registrationType = "ATTENDEE" } = body

    if (!facultyIds && !studentIds) {
      return NextResponse.json({ error: "Must provide facultyIds or studentIds" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode
      return NextResponse.json({
        success: true,
        registrations: [],
        benefitsUsed: 0,
      })
    }

    // Get campus partner
    const campusPartner = await prisma.campusPartner.findFirst({
      where: {
        organizationId: tenant.id,
        status: "ACTIVE",
      },
      include: {
        benefitUsage: {
          where: {
            benefitType: "ACADEMIC_EVENTS",
            periodEnd: { gte: new Date() },
          },
        },
      },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found or inactive" }, { status: 404 })
    }

    // Check benefit availability
    const academicEventsBenefit = campusPartner.benefitUsage[0]
    const totalToRegister = (facultyIds?.length || 0) + (studentIds?.length || 0)

    if (!academicEventsBenefit || academicEventsBenefit.remaining < totalToRegister) {
      return NextResponse.json(
        {
          error: "Insufficient academic event benefits",
          required: totalToRegister,
          available: academicEventsBenefit?.remaining || 0,
        },
        { status: 400 },
      )
    }

    // Verify conference exists and is open for registration
    const conference = await prisma.conference.findUnique({
      where: { id: conferenceId },
    })

    if (!conference || conference.registrationDeadline < new Date()) {
      return NextResponse.json({ error: "Conference not found or registration closed" }, { status: 400 })
    }

    const registrations = []

    // Register faculty members
    if (facultyIds && facultyIds.length > 0) {
      for (const facultyId of facultyIds) {
        const faculty = await prisma.faculty.findUnique({
          where: { id: facultyId },
          include: { user: true },
        })

        if (faculty && faculty.campusPartnerId === campusPartner.id) {
          const registration = await prisma.conferenceRegistration.create({
            data: {
              conferenceId,
              userId: faculty.userId,
              campusPartnerId: campusPartner.id,
              facultyId: faculty.id,
              registrationType,
              benefitUsed: true,
              paymentStatus: "WAIVED",
              status: "REGISTERED",
            },
          })
          registrations.push(registration)

          // Create benefit usage history
          await prisma.benefitUsageHistory.create({
            data: {
              benefitUsageId: academicEventsBenefit.id,
              campusPartnerId: campusPartner.id,
              benefitType: "ACADEMIC_EVENTS",
              actionType: "REGISTRATION",
              resourceId: registration.id,
              resourceType: "CONFERENCE_REGISTRATION",
              userId: faculty.userId,
              facultyId: faculty.id,
              consumed: 1,
              description: `Conference registration: ${conference.name}`,
            },
          })
        }
      }
    }

    // Register students
    if (studentIds && studentIds.length > 0) {
      for (const studentId of studentIds) {
        const student = await prisma.student.findUnique({
          where: { id: studentId },
          include: { user: true },
        })

        if (student && student.campusPartnerId === campusPartner.id) {
          const registration = await prisma.conferenceRegistration.create({
            data: {
              conferenceId,
              userId: student.userId,
              campusPartnerId: campusPartner.id,
              studentId: student.id,
              registrationType,
              benefitUsed: true,
              paymentStatus: "WAIVED",
              status: "REGISTERED",
            },
          })
          registrations.push(registration)

          // Create benefit usage history
          await prisma.benefitUsageHistory.create({
            data: {
              benefitUsageId: academicEventsBenefit.id,
              campusPartnerId: campusPartner.id,
              benefitType: "ACADEMIC_EVENTS",
              actionType: "REGISTRATION",
              resourceId: registration.id,
              resourceType: "CONFERENCE_REGISTRATION",
              userId: student.userId,
              studentId: student.id,
              consumed: 1,
              description: `Conference registration: ${conference.name}`,
            },
          })
        }
      }
    }

    // Update benefit usage
    await prisma.benefitUsage.update({
      where: { id: academicEventsBenefit.id },
      data: {
        used: { increment: registrations.length },
        remaining: { decrement: registrations.length },
      },
    })

    return NextResponse.json({
      success: true,
      registrations,
      benefitsUsed: registrations.length,
      benefitsRemaining: academicEventsBenefit.remaining - registrations.length,
    })
  } catch (error) {
    console.error("[v0] Conference registration error:", error)
    return NextResponse.json({ error: "Failed to register for conference" }, { status: 500 })
  }
}

export async function GET(request: Request, { params }: { params: { conferenceId: string } }) {
  try {
    const { session, tenant } = await getRequestContext(request)
    const { conferenceId } = params

    if (!prisma) {
      return NextResponse.json({ registrations: [] })
    }

    // Get campus partner
    const campusPartner = await prisma.campusPartner.findFirst({
      where: {
        organizationId: tenant.id,
      },
    })

    if (!campusPartner) {
      return NextResponse.json({ registrations: [] })
    }

    const registrations = await prisma.conferenceRegistration.findMany({
      where: {
        conferenceId,
        campusPartnerId: campusPartner.id,
      },
      include: {
        faculty: { select: { name: true, email: true, department: true } },
        student: { select: { name: true, email: true, program: true } },
        conference: { select: { name: true, startDate: true, location: true } },
      },
      orderBy: { registeredAt: "desc" },
    })

    return NextResponse.json({ registrations })
  } catch (error) {
    console.error("[v0] Get registrations error:", error)
    return NextResponse.json({ error: "Failed to fetch registrations" }, { status: 500 })
  }
}
