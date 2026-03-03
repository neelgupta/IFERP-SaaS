import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"

/**
 * Middleware guard to check messaging access before processing request
 * Use this in messaging API routes for centralized permission checking
 */
export async function withMessagingAccess(
  handler: (request: NextRequest, session: any, user: any) => Promise<Response>,
) {
  return async (request: NextRequest) => {
    try {
      const session = await getSession()
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          organizationId: true,
          role: true,
          hasMessagingAccess: true,
        },
      })

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      const hasAccess = user.role === "ADMIN" || user.hasMessagingAccess
      if (!hasAccess) {
        return NextResponse.json({ error: "Messaging access denied. Contact your administrator." }, { status: 403 })
      }

      return await handler(request, session, user)
    } catch (error) {
      console.error("[v0] Messaging access guard error:", error)
      return NextResponse.json({ error: "Access check failed" }, { status: 500 })
    }
  }
}

/**
 * Middleware guard to check newsletter access
 */
export async function withNewsletterAccess(
  handler: (request: NextRequest, session: any, user: any) => Promise<Response>,
) {
  return async (request: NextRequest) => {
    try {
      const session = await getSession()
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          organizationId: true,
          role: true,
          hasNewsletterAccess: true,
        },
      })

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      const hasAccess = user.role === "ADMIN" || user.hasNewsletterAccess
      if (!hasAccess) {
        return NextResponse.json({ error: "Newsletter access denied. Contact your administrator." }, { status: 403 })
      }

      return await handler(request, session, user)
    } catch (error) {
      console.error("[v0] Newsletter access guard error:", error)
      return NextResponse.json({ error: "Access check failed" }, { status: 500 })
    }
  }
}

/**
 * Check if user can access specific conversation
 */
export async function canAccessConversation(userId: string, conversationId: string): Promise<boolean> {
  const participant = await prisma.messageConversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
  })

  return !!participant && !participant.leftAt
}

/**
 * Check if user can delete message (only message sender or admin)
 */
export async function canDeleteMessage(userId: string, messageId: string, userRole: string): Promise<boolean> {
  if (userRole === "ADMIN") return true

  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: { senderId: true },
  })

  return message?.senderId === userId
}
