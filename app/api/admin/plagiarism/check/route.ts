import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { submitForPlagiarismCheck } from "@/lib/plagiarism"
import { prisma } from "@/lib/db"
import { mockPlagiarismData } from "@/lib/data/admin-plagiarism-stats"

export async function POST(request: NextRequest) {
  try {
    if (prisma) {
      const { session, tenant } = await getSessionAndTenant(request)
      if (!session || !hasRole(session, "ADMIN")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const { submissionId, provider = "turnitin" } = await request.json()

      const submission = await prisma.submission.findFirst({
        where: {
          id: submissionId,
          organizationId: tenant.id,
        },
        include: { files: { where: { fileType: "manuscript" }, take: 1 } },
      })

      if (!submission) {
        return NextResponse.json({ error: "Submission not found" }, { status: 404 })
      }

      const manuscriptFile = submission.files[0]
      if (!manuscriptFile) {
        return NextResponse.json({ error: "No manuscript file found" }, { status: 400 })
      }

      const reportId = await submitForPlagiarismCheck(submissionId, manuscriptFile.fileUrl, provider)

      return NextResponse.json({ reportId, message: "Plagiarism check initiated" })
    }

    // Mock mode
    const { submissionId, provider = "turnitin" } = await request.json()

    // Simulate plagiarism check delay
    await new Promise((resolve) => setTimeout(resolve, 2000))

    const randomScore = Math.floor(Math.random() * 40) + 5 // 5-45%
    const timestamp = new Date()

    // Update mock data
    const submission = mockPlagiarismData.submissions.find((s) => s.id === submissionId)
    if (submission) {
      submission.plagiarismScore = randomScore
      submission.plagiarismCheckedAt = timestamp
    }

    return NextResponse.json({
      success: true,
      submissionId,
      provider,
      score: randomScore,
      status: "completed",
      checkedAt: timestamp,
      reportUrl: `https://turnitin.com/report/${submissionId}`,
      message: "Plagiarism check completed successfully",
    })
  } catch (error) {
    console.error("Plagiarism check error:", error)
    return NextResponse.json({ error: "Failed to initiate check" }, { status: 500 })
  }
}
