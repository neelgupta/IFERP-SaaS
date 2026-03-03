import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getRequestContext } from "@/lib/api-helpers"

export async function POST(request: Request) {
  try {
    const { session, tenant } = await getRequestContext(request)
    const body = await request.json()

    const {
      conferenceId,
      trackId,
      title,
      abstract,
      keywords,
      type = "FULL_PAPER",
      facultyId,
      studentId,
      coAuthors,
    } = body

    // Validate required fields
    if (!conferenceId || !title || !abstract) {
      return NextResponse.json({ error: "Missing required fields: conferenceId, title, abstract" }, { status: 400 })
    }

    if (!facultyId && !studentId) {
      return NextResponse.json({ error: "Must provide either facultyId or studentId" }, { status: 400 })
    }

    if (!prisma) {
      // Demo mode
      return NextResponse.json({
        success: true,
        submission: {
          id: "sub-demo-1",
          title,
          status: "SUBMITTED",
        },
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
            benefitType: "PAPER_SUBMISSIONS",
            periodEnd: { gte: new Date() },
          },
        },
      },
    })

    if (!campusPartner) {
      return NextResponse.json({ error: "Campus partner not found or inactive" }, { status: 404 })
    }

    // Check if benefit is available
    const submissionBenefit = campusPartner.benefitUsage.find((b) => b.benefitType === "PAPER_SUBMISSIONS")

    const useBenefit = submissionBenefit && submissionBenefit.remaining > 0

    // Get user ID based on faculty or student
    let userId: string
    if (facultyId) {
      const faculty = await prisma.faculty.findUnique({
        where: { id: facultyId },
        include: { user: true },
      })
      if (!faculty || faculty.campusPartnerId !== campusPartner.id) {
        return NextResponse.json({ error: "Faculty not found" }, { status: 404 })
      }
      userId = faculty.userId
    } else {
      const student = await prisma.student.findUnique({
        where: { id: studentId! },
        include: { user: true },
      })
      if (!student || student.campusPartnerId !== campusPartner.id) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 })
      }
      userId = student.userId
    }

    // Create submission
    const submission = await prisma.submission.create({
      data: {
        organizationId: tenant.id,
        conferenceId,
        trackId,
        authorId: userId,
        title,
        abstract,
        keywords: keywords || [],
        type,
        status: "SUBMITTED",
        submittedAt: new Date(),
        campusPartnerId: campusPartner.id,
        facultyId,
        studentId,
        submittedBy: "CAMPUS_PARTNER",
        benefitUsed: useBenefit,
        paymentStatus: useBenefit ? "WAIVED" : "PENDING",
      },
    })

    // Add co-authors if provided
    if (coAuthors && Array.isArray(coAuthors)) {
      await Promise.all(
        coAuthors.map((coAuthor: any, index: number) =>
          prisma.coAuthor.create({
            data: {
              submissionId: submission.id,
              email: coAuthor.email,
              firstName: coAuthor.firstName,
              lastName: coAuthor.lastName,
              affiliation: coAuthor.affiliation,
              country: coAuthor.country,
              sortOrder: index + 1,
            },
          }),
        ),
      )
    }

    // If using benefit, update usage
    if (useBenefit && submissionBenefit) {
      await prisma.benefitUsage.update({
        where: { id: submissionBenefit.id },
        data: {
          used: { increment: 1 },
          remaining: { decrement: 1 },
        },
      })

      // Create usage history
      await prisma.benefitUsageHistory.create({
        data: {
          benefitUsageId: submissionBenefit.id,
          campusPartnerId: campusPartner.id,
          benefitType: "PAPER_SUBMISSIONS",
          actionType: "SUBMISSION",
          resourceId: submission.id,
          resourceType: "SUBMISSION",
          userId,
          facultyId,
          studentId,
          consumed: 1,
          description: `Paper submission: ${title}`,
        },
      })
    }

    // Create registration eligibility (will be activated if paper is accepted)
    await prisma.conferenceRegistrationEligibility.create({
      data: {
        submissionId: submission.id,
        userId,
        conferenceId,
        campusPartnerId: campusPartner.id,
        facultyId,
        studentId,
        eligibleAt: new Date(),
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
