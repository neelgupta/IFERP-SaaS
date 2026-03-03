import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateVerificationCode } from "@/lib/payment"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { submissionId, userId, type, title } = body

    let recipientName = ""
    let conferenceName = ""
    let paperTitle = ""

    if (submissionId) {
      const submission = await prisma.submission.findUnique({
        where: {
          id: submissionId,
          organizationId: tenant.id,
        },
        include: {
          author: true,
          conference: true,
        },
      })

      if (!submission) {
        return NextResponse.json({ error: "Submission not found" }, { status: 404 })
      }

      recipientName = `${submission.author.firstName} ${submission.author.lastName}`
      conferenceName = submission.conference.name
      paperTitle = submission.title

      const certificate = await prisma.certificate.create({
        data: {
          userId: submission.authorId,
          organizationId: tenant.id,
          type: type || "PRESENTATION",
          title: title || (type === "BEST_PAPER" ? "Best Paper Award" : "Certificate of Presentation"),
          recipientName,
          conferenceName,
          paperTitle,
          verificationCode: generateVerificationCode(),
        },
      })

      await prisma.notification.create({
        data: {
          userId: submission.authorId,
          organizationId: tenant.id,
          type: "CERTIFICATE",
          title: "Certificate Generated",
          message: `Your ${certificate.title} is ready for download.`,
          link: `/certificates`,
        },
      })

      return NextResponse.json({ certificate })
    }

    if (userId) {
      const user = await prisma.user.findUnique({
        where: {
          id: userId,
          organizationId: tenant.id,
        },
      })

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      const certificate = await prisma.certificate.create({
        data: {
          userId,
          organizationId: tenant.id,
          type: type || "PARTICIPATION",
          title: title || "Certificate of Participation",
          recipientName: `${user.firstName} ${user.lastName}`,
          conferenceName,
          verificationCode: generateVerificationCode(),
        },
      })

      await prisma.notification.create({
        data: {
          userId,
          organizationId: tenant.id,
          type: "CERTIFICATE",
          title: "Certificate Generated",
          message: `Your ${certificate.title} is ready for download.`,
          link: `/certificates`,
        },
      })

      return NextResponse.json({ certificate })
    }

    return NextResponse.json({ error: "Either submissionId or userId is required" }, { status: 400 })
  } catch (error) {
    console.error("Certificate generation error:", error)
    return NextResponse.json({ error: "Failed to generate certificate" }, { status: 500 })
  }
}
