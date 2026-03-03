import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { createManualPlagiarismReport } from "@/lib/plagiarism"
import { prisma } from "@/lib/db"
import { mockPlagiarismData } from "@/lib/data/admin-plagiarism-stats"

export async function POST(request: NextRequest) {
  try {
    const { submissionId, score, reportUrl, notes, provider = "Manual" } = await request.json()

    // Validation
    if (!submissionId) {
      return NextResponse.json({ error: "Submission ID is required" }, { status: 400 })
    }

    if (score === undefined || score === null) {
      return NextResponse.json({ error: "Plagiarism score is required" }, { status: 400 })
    }

    const parsedScore = Number.parseFloat(score)
    if (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      return NextResponse.json({ error: "Score must be between 0 and 100" }, { status: 400 })
    }

    if (prisma) {
      const { session, tenant } = await getSessionAndTenant(request)
      if (!hasRole(session, "ADMIN")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const submission = await prisma.submission.findFirst({
        where: {
          id: submissionId,
          organizationId: tenant.id,
        },
      })

      if (!submission) {
        return NextResponse.json({ error: "Submission not found" }, { status: 404 })
      }

      await createManualPlagiarismReport(submissionId, parsedScore, reportUrl, session.id)

      return NextResponse.json({ message: "Manual report uploaded" })
    }

    // Mock mode
    const timestamp = new Date()

    // Update mock data
    const submission = mockPlagiarismData.submissions.find((s) => s.id === submissionId)
    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    submission.plagiarismScore = parsedScore
    submission.plagiarismCheckedAt = timestamp

    return NextResponse.json({
      success: true,
      submissionId,
      score: parsedScore,
      method: "MANUAL",
      provider,
      reportUrl: reportUrl || null,
      notes: notes || null,
      checkedAt: timestamp,
      message: "Manual plagiarism report uploaded successfully",
    })
  } catch (error) {
    console.error("Manual report error:", error)
    return NextResponse.json({ error: "Failed to upload report" }, { status: 500 })
  }
}
