import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check messaging access
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!user?.hasMessagingAccess && user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Messaging access denied" }, { status: 403 })
    }

    const body = await request.json()
    const { conversationId, content, messageType = "TEXT", attachmentIds = [] } = body

    if (!conversationId || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is part of conversation
    const participant = await prisma.messageConversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: session.user.id,
        },
      },
    })

    if (!participant || participant.leftAt) {
      return NextResponse.json({ error: "Not a participant in this conversation" }, { status: 403 })
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        organizationId: user.organizationId,
        conversationId,
        senderId: session.user.id,
        content,
        messageType,
        status: "SENT",
        sentAt: new Date(),
      },
      include: {
        sender: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        attachments: true,
      },
    })

    // Log action
    await prisma.messageAuditLog.create({
      data: {
        organizationId: user.organizationId,
        userId: session.user.id,
        action: "SEND",
        messageId: message.id,
        conversationId,
        details: {
          messageType,
          contentLength: content.length,
        },
      },
    })

    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error sending message:", error)
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 })
  }
}

// Helper to get session
async function getSession(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  if (!authHeader) return null

  const token = authHeader.split(" ")[1]
  if (!token) return null

  // Decode JWT or fetch session from database
  // This is simplified - use your actual session management
  return {
    user: {
      id: "user-id-from-token",
    },
  }
}
