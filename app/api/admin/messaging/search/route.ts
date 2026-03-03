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

    const { q = "", conversationId = "" } = Object.fromEntries(request.nextUrl.searchParams)

    if (!q || q.length < 2) {
      return NextResponse.json({ error: "Query must be at least 2 characters" }, { status: 400 })
    }

    const whereClause: any = {
      organizationId: user.organizationId,
      content: { contains: q, mode: "insensitive" },
    }

    if (conversationId) {
      whereClause.conversationId = conversationId
    }

    const messages = await prisma.message.findMany({
      where: whereClause,
      include: {
        sender: { select: { id: true, email: true } },
        conversation: { select: { id: true, title: true } },
      },
      orderBy: { sentAt: "desc" },
      take: 50,
    })

    return NextResponse.json({ results: messages, count: messages.length })
  } catch (error) {
    console.error("[v0] Error searching messages:", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
