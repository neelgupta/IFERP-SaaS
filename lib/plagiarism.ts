import { prisma } from "./db"

export interface PlagiarismResult {
  score: number
  reportUrl?: string
  sources?: Array<{
    url: string
    similarity: number
    matchedText: string
  }>
  status: "pending" | "processing" | "completed" | "failed"
}

// Turnitin API configuration
export interface TurnitinConfig {
  apiKey: string
  apiUrl: string
  webhookUrl: string
}

export function getTurnitinConfig(): TurnitinConfig {
  return {
    apiKey: process.env.TURNITIN_API_KEY || "",
    apiUrl: process.env.TURNITIN_API_URL || "https://api.turnitin.com/api/v1",
    webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/turnitin`,
  }
}

// Submit document for plagiarism check
export async function submitForPlagiarismCheck(
  submissionId: string,
  fileUrl: string,
  organizationId: string,
  provider: "manual" | "turnitin" = "turnitin",
): Promise<string> {
  const submission = await prisma.submission.findUnique({
    where: {
      id: submissionId,
      organizationId, // Validate submission belongs to tenant
    },
    include: { author: true },
  })

  if (!submission) throw new Error("Submission not found")

  // Create plagiarism report record
  const report = await prisma.plagiarismReport.create({
    data: {
      submissionId,
      provider,
      score: 0,
      reportData: { status: "pending", fileUrl },
    },
  })

  if (provider === "turnitin") {
    // In production, call Turnitin API
    // const config = getTurnitinConfig()
    // const response = await fetch(`${config.apiUrl}/submissions`, { ... })

    // For now, simulate async processing
    setTimeout(async () => {
      await processPlagiarismCheck(report.id)
    }, 5000)
  }

  return report.id
}

// Process plagiarism check (called by webhook or simulation)
export async function processPlagiarismCheck(reportId: string): Promise<void> {
  const report = await prisma.plagiarismReport.findUnique({
    where: { id: reportId },
    include: {
      submission: {
        select: { id: true, organizationId: true },
      },
    },
  })

  if (!report) return

  // Simulate plagiarism score (in production, this comes from Turnitin)
  const simulatedScore = Math.random() * 30 // 0-30% similarity

  await prisma.plagiarismReport.update({
    where: { id: reportId },
    data: {
      score: simulatedScore,
      reportData: {
        status: "completed",
        checkedAt: new Date().toISOString(),
        sources: [
          { url: "https://example.com/paper1", similarity: simulatedScore * 0.4 },
          { url: "https://example.com/paper2", similarity: simulatedScore * 0.3 },
          { url: "https://example.com/paper3", similarity: simulatedScore * 0.3 },
        ],
      },
    },
  })

  // Update submission with latest plagiarism score
  await prisma.submission.update({
    where: {
      id: report.submissionId,
      organizationId: report.submission.organizationId, // Validate tenant
    },
    data: {
      plagiarismScore: simulatedScore,
      plagiarismCheckedAt: new Date(),
    },
  })

  // Notify admin if score is high
  if (simulatedScore > 20) {
    const admins = await prisma.user.findMany({
      where: {
        roles: { has: "ADMIN" },
        organizationId: report.submission.organizationId,
      },
    })

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          organizationId: report.submission.organizationId, // Add organization context
          type: "SYSTEM",
          title: "High Plagiarism Score Detected",
          message: `Submission has a plagiarism score of ${simulatedScore.toFixed(1)}%. Please review.`,
          link: `/admin/submissions/${report.submissionId}`,
        },
      })
    }
  }
}

// Manual plagiarism check (admin uploads report)
export async function createManualPlagiarismReport(
  submissionId: string,
  score: number,
  reportUrl: string,
  checkedBy: string,
  organizationId: string,
): Promise<void> {
  await prisma.plagiarismReport.create({
    data: {
      submissionId,
      provider: "manual",
      score,
      reportUrl,
      checkedBy,
      reportData: {
        status: "completed",
        checkedAt: new Date().toISOString(),
      },
    },
  })

  await prisma.submission.update({
    where: {
      id: submissionId,
      organizationId, // Validate tenant
    },
    data: {
      plagiarismScore: score,
      plagiarismReportUrl: reportUrl,
      plagiarismCheckedAt: new Date(),
    },
  })
}
