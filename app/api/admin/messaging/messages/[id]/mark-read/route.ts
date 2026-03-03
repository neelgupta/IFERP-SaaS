import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const message = await prisma.message.findUnique({
      where: { id: params.id },
      include: { conversation: true },
    })

    if (!message) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    // Check if user is in conversation
    const participant = await prisma.messageConversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: message.conversationId,
          userId: session.user.id,
        },
      },
    })

    if (!participant || participant.leftAt) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Create or update read receipt
    const readReceipt = await prisma.messageRead.upsert({
      where: {
        messageId_userId: {
          messageId: message.id,
          userId: session.user.id,
        },
      },
      create: {
        organizationId: message.organizationId,
        messageId: message.id,
        userId: session.user.id,
        readAt: new Date(),
      },
      update: {
        readAt: new Date(),
      },
    })

    // Update message if all participants have read
    const participantCount = await prisma.messageConversationParticipant.count({
      where: {
        conversationId: message.conversationId,
        leftAt: null,
      },
    })

    const readCount = await prisma.messageRead.count({
      where: { messageId: message.id },
    })

    if (readCount === participantCount) {
      await prisma.message.update({
        where: { id: message.id },
        data: { status: "READ", readAt: new Date() },
      })
    }

    // Log action
    await prisma.messageAuditLog.create({
      data: {
        organizationId: message.organizationId,
        userId: session.user.id,
        action: "READ",
        messageId: message.id,
        conversationId: message.conversationId,
      },
    })

    return NextResponse.json({ readReceipt }, { status: 200 })
  } catch (error) {
    console.error("[v0] Error marking message as read:", error)
    return NextResponse.json({ error: "Failed to mark as read" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
