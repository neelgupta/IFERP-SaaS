import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateVerificationCode } from "@/lib/payment"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const existingSlot = await prisma.sessionSlot.findFirst({
      where: {
        id,
        session: {
          conference: {
            organizationId: tenant.id,
          },
        },
      },
    })

    if (!existingSlot) {
      return NextResponse.json({ error: "Session slot not found" }, { status: 404 })
    }

    const slot = await prisma.sessionSlot.update({
      where: { id },
      data: {
        isPresented: true,
        presentedAt: new Date(),
      },
      include: {
        submission: {
          include: {
            author: true,
            conference: true,
          },
        },
      },
    })

    await prisma.certificate.create({
      data: {
        organizationId: tenant.id,
        userId: slot.submission.authorId,
        type: "PRESENTATION",
        title: "Certificate of Presentation",
        recipientName: `${slot.submission.author.firstName} ${slot.submission.author.lastName}`,
        conferenceName: slot.submission.conference.name,
        paperTitle: slot.submission.title,
        verificationCode: generateVerificationCode(),
      },
    })

    await prisma.notification.create({
      data: {
        organizationId: tenant.id,
        userId: slot.submission.authorId,
        type: "CERTIFICATE",
        title: "Presentation Certificate Generated",
        message: `Your presentation certificate for "${slot.submission.title}" is ready for download.`,
        link: "/certificates",
      },
    })

    return NextResponse.json({ slot })
  } catch (error) {
    console.error("Mark presented error:", error)
    return NextResponse.json({ error: "Failed to mark as presented" }, { status: 500 })
  }
}
