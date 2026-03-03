import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const conversation = await prisma.messageConversation.findUnique({
      where: { id: params.id },
      include: {
        messages: {
          include: {
            sender: { select: { id: true, email: true, firstName: true, lastName: true } },
            attachments: true,
          },
          orderBy: { sentAt: "asc" },
        },
        participants: {
          include: { user: { select: { id: true, email: true } } },
          where: { leftAt: null },
        },
      },
    })

    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    // Verify access
    const isParticipant = conversation.participants.some((p) => p.userId === session.user.id)
    if (!isParticipant) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    return NextResponse.json(conversation)
  } catch (error) {
    console.error("[v0] Error fetching conversation:", error)
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
