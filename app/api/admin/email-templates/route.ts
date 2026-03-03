import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"
import { mockEmailTemplates } from "@/lib/data/admin-email-templates-stats"
import { hasRole } from "@/lib/auth" // Declaring the hasRole variable

const defaultVariables: Record<string, string[]> = {
  submission_confirmation: [
    "authorName",
    "paperTitle",
    "conferenceName",
    "submissionId",
    "submissionDate",
    "dashboardUrl",
  ],
  submission_status_update: ["authorName", "paperTitle", "newStatus", "statusMessage", "dashboardUrl"],
  review_assignment: ["reviewerName", "paperTitle", "conferenceName", "deadline", "reviewUrl"],
  review_reminder: ["reviewerName", "paperTitle", "deadline", "reminderType", "reviewUrl"],
  reviewer_invitation: [
    "reviewerName",
    "conferenceName",
    "paperTitle",
    "deadline",
    "invitationMessage",
    "acceptUrl",
    "declineUrl",
    "expiryDate",
  ],
  acceptance_letter: [
    "authorName",
    "paperTitle",
    "conferenceName",
    "submissionId",
    "cameraReadyDeadline",
    "registrationDeadline",
    "dashboardUrl",
  ],
  rejection_letter: ["authorName", "paperTitle", "conferenceName", "dashboardUrl"],
  revision_request: ["authorName", "paperTitle", "revisionDeadline", "reviewerComments", "dashboardUrl"],
  payment_confirmation: [
    "userName",
    "orderId",
    "currency",
    "amount",
    "transactionId",
    "paymentDate",
    "itemsList",
    "dashboardUrl",
  ],
  certificate_ready: ["userName", "certificateTitle", "conferenceName", "verificationCode", "downloadUrl", "verifyUrl"],
  deadline_reminder: ["userName", "deadlineType", "conferenceName", "deadlineDate", "timeRemaining", "actionUrl"],
}

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!prisma) {
      console.log("[v0] No database connection, returning mock email templates")
      return NextResponse.json({ templates: mockEmailTemplates })
    }

    try {
      const templates = await prisma.emailTemplate.findMany({
        where: {
          organizationId: tenant.id,
        },
        orderBy: { name: "asc" },
      })

      if (templates.length === 0) {
        console.log("[v0] Database empty, returning mock email templates")
        return NextResponse.json({ templates: mockEmailTemplates })
      }

      return NextResponse.json({ templates })
    } catch (dbError) {
      console.error("[v0] Database error in email templates, using mock data:", dbError)
      return NextResponse.json({ templates: mockEmailTemplates })
    }
  } catch (error) {
    console.error("[v0] Email templates GET error:", error)
    return NextResponse.json({ templates: mockEmailTemplates }, { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { name } = await request.json()

    const template = await prisma.emailTemplate.create({
      data: {
        organizationId: tenant.id,
        name,
        subject: `Default subject for ${name}`,
        body: `<p>Default body for ${name}</p>`,
        variables: defaultVariables[name] || [],
        isActive: true,
      },
    })

    return NextResponse.json({ template })
  } catch (error) {
    console.error("[v0] Create template error:", error)
    return NextResponse.json({ error: "Failed to create template" }, { status: 500 })
  }
}
