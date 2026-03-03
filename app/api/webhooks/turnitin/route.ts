import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { reportId, status, score, reportUrl } = body

    // Verify webhook signature in production
    // const signature = request.headers.get("x-turnitin-signature")

    const report = await prisma.plagiarismReport.findUnique({
      where: { id: reportId },
      include: {
        submission: {
          select: {
            id: true,
            organizationId: true,
          },
        },
      },
    })

    if (!report || !report.submission) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 })
    }

    if (status === "completed") {
      await prisma.plagiarismReport.update({
        where: { id: reportId },
        data: {
          score,
          reportUrl,
          reportData: body,
        },
      })

      // Update submission
      await prisma.submission.update({
        where: {
          id: report.submissionId,
          organizationId: report.submission.organizationId, // Validate tenant
        },
        data: {
          plagiarismScore: score,
          plagiarismReportUrl: reportUrl,
          plagiarismCheckedAt: new Date(),
        },
      })

      const admins = await prisma.user.findMany({
        where: {
          organizationId: report.submission.organizationId,
          role: "ADMIN",
        },
        select: { id: true },
      })

      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            organizationId: report.submission.organizationId,
            type: "PLAGIARISM",
            title: "Plagiarism Check Complete",
            message: `Plagiarism check completed with score: ${score}%`,
            link: `/admin/submissions/${report.submissionId}`,
          },
        })
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("Turnitin webhook error:", error)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}
