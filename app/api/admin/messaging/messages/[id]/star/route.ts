import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { starred } = body

    const message = await prisma.message.update({
      where: { id: params.id },
      data: { isStarred: starred },
      include: {
        sender: { select: { email: true } },
        conversation: true,
      },
    })

    // Log action
    await prisma.messageAuditLog.create({
      data: {
        organizationId: message.organizationId,
        userId: session.user.id,
        action: starred ? "STAR" : "UNSTAR",
        messageId: message.id,
        conversationId: message.conversationId,
      },
    })

    return NextResponse.json({ message })
  } catch (error) {
    console.error("[v0] Error starring message:", error)
    return NextResponse.json({ error: "Failed to update" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
