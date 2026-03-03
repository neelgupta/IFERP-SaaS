import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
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

    // Get messaging stats
    const stats = {
      totalMessages: await prisma.message.count({
        where: { organizationId: user.organizationId },
      }),
      totalConversations: await prisma.messageConversation.count({
        where: { organizationId: user.organizationId },
      }),
      activeUsers: await prisma.messageConversationParticipant.findMany({
        where: {
          organization: { id: user.organizationId },
        },
        distinct: ["userId"],
      }),
      messagesByStatus: await prisma.message.groupBy({
        by: ["status"],
        where: { organizationId: user.organizationId },
        _count: true,
      }),
      recentActivity: await prisma.message.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { sentAt: "desc" },
        take: 10,
        select: {
          id: true,
          content: true,
          sentAt: true,
          sender: { select: { email: true } },
        },
      }),
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Error fetching analytics:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
