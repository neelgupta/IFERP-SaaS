import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (!user?.hasMessagingAccess && user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const body = await request.json()
    const { title, participantIds = [] } = body

    // Create conversation
    const conversation = await prisma.messageConversation.create({
      data: {
        organizationId: user.organizationId,
        title: title || "New Conversation",
        createdBy: session.user.id,
        participants: {
          create: [
            { organizationId: user.organizationId, userId: session.user.id },
            ...participantIds.map((id: string) => ({
              organizationId: user.organizationId,
              userId: id,
            })),
          ],
        },
      },
      include: {
        participants: {
          select: { user: { select: { id: true, email: true } } },
        },
      },
    })

    return NextResponse.json(conversation, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating conversation:", error)
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
