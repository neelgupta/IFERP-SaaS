import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { syncSubmissionStatusToZoho } from "@/lib/zoho-sync"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { ids, action, message } = await request.json()

    const status = action === "accept" ? "ACCEPTED" : "REJECTED"

    await prisma.submission.updateMany({
      where: {
        id: { in: ids },
        organizationId: tenant.id,
      },
      data: { status },
    })

    const submissions = await prisma.submission.findMany({
      where: {
        id: { in: ids },
        organizationId: tenant.id,
      },
      select: { id: true, authorId: true, title: true },
    })

    await prisma.notification.createMany({
      data: submissions.map((sub) => ({
        userId: sub.authorId,
        organizationId: tenant.id,
        type: "SUBMISSION" as const,
        title: `Submission ${status.replace(/_/g, " ")}`,
        message: message || `Your submission "${sub.title}" has been ${status.toLowerCase().replace(/_/g, " ")}.`,
        link: `/submissions/${sub.id}`,
      })),
    })

    // Fire-and-forget: Sync status changes to Zoho CRM
    for (const sub of submissions) {
      syncSubmissionStatusToZoho(tenant.id, {
        submissionId: sub.id,
        title: sub.title,
        newStatus: status,
      })
    }

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        organizationId: tenant.id,
        action: `BULK_${action.toUpperCase()}`,
        entityType: "Submission",
        newData: { ids, message },
      },
    })

    return NextResponse.json({ success: true, count: ids.length })
  } catch (error) {
    console.error("Bulk action error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
