import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { sessionId, submissionId } = await request.json()

    const conferenceSession = await prisma.conferenceSession.findFirst({
      where: {
        id: sessionId,
        organizationId: tenant.id,
      },
    })

    if (!conferenceSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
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

    // Get current slot count for ordering
    const slotCount = await prisma.sessionSlot.count({
      where: { sessionId },
    })

    const slot = await prisma.sessionSlot.create({
      data: {
        sessionId,
        submissionId,
        sortOrder: slotCount,
      },
    })

    return NextResponse.json({ slot })
  } catch (error) {
    console.error("Session assignment error:", error)
    return NextResponse.json({ error: "Failed to assign submission" }, { status: 500 })
  }
}
