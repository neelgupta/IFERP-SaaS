import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { status, message } = await request.json()

    const existingSubmission = await prisma.submission.findFirst({
      where: {
        id,
        organizationId: tenant.id,
      },
    })

    if (!existingSubmission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const submission = await prisma.submission.update({
      where: { id },
      data: { status },
      include: { author: true },
    })

    await prisma.notification.create({
      data: {
        organizationId: tenant.id,
        userId: submission.authorId,
        type: "SUBMISSION",
        title: `Submission ${status.replace(/_/g, " ")}`,
        message:
          message || `Your submission "${submission.title}" has been ${status.toLowerCase().replace(/_/g, " ")}.`,
        link: `/submissions/${id}`,
      },
    })

    await prisma.auditLog.create({
      data: {
        organizationId: tenant.id,
        userId: session.id,
        action: "STATUS_CHANGE",
        entityType: "Submission",
        entityId: id,
        newData: { status, message },
      },
    })

    return NextResponse.json({ success: true, submission })
  } catch (error) {
    console.error("Status update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
