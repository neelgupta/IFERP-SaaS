import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { id } = await params

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
    })

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    if (certificate.organizationId !== tenant.id) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    if (certificate.userId !== session.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Update download count
    await prisma.certificate.update({
      where: { id },
      data: {
        downloadCount: { increment: 1 },
        lastDownloadedAt: new Date(),
      },
    })

    // In production, generate actual PDF certificate
    // For now, return certificate data for client-side PDF generation
    return NextResponse.json({
      certificate: {
        id: certificate.id,
        type: certificate.type,
        title: certificate.title,
        recipientName: certificate.recipientName,
        conferenceName: certificate.conferenceName,
        paperTitle: certificate.paperTitle,
        issueDate: certificate.issueDate,
        verificationCode: certificate.verificationCode,
      },
    })
  } catch (error) {
    console.error("Certificate download error:", error)
    return NextResponse.json({ error: "Download failed" }, { status: 500 })
  }
}
