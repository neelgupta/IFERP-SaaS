import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

/**
 * Middleware to check messaging feature access
 * Verifies user has messaging access enabled and is in correct organization
 */
export async function checkMessagingAccess(request: NextRequest, userId: string, organizationId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        hasMessagingAccess: true,
        role: true,
        organizationId: true,
      },
    })

    if (!user) {
      return {
        allowed: false,
        error: "User not found",
        status: 404,
      }
    }

    // Check org match
    if (user.organizationId !== organizationId) {
      return {
        allowed: false,
        error: "Organization mismatch",
        status: 403,
      }
    }

    // Check messaging access (admins always allowed)
    if (user.role === "ADMIN") {
      return { allowed: true }
    }

    if (!user.hasMessagingAccess) {
      return {
        allowed: false,
        error: "Messaging access not enabled",
        status: 403,
      }
    }

    return { allowed: true }
  } catch (error) {
    console.error("[v0] Messaging access check failed:", error)
    return {
      allowed: false,
      error: "Access check failed",
      status: 500,
    }
  }
}

/**
 * Middleware to verify user is participant in conversation
 */
export async function checkConversationAccess(userId: string, conversationId: string) {
  try {
    const participant = await prisma.messageConversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    })

    if (!participant || participant.leftAt) {
      return {
        allowed: false,
        error: "Not a participant in this conversation",
        status: 403,
      }
    }

    return { allowed: true }
  } catch (error) {
    console.error("[v0] Conversation access check failed:", error)
    return {
      allowed: false,
      error: "Access check failed",
      status: 500,
    }
  }
}

/**
 * Middleware to rate limit messaging operations
 */
export async function checkRateLimit(
  userId: string,
  action: "SEND" | "CREATE_CONVERSATION" | "UPLOAD_ATTACHMENT",
  organizationId: string,
) {
  try {
    const limits = {
      SEND: { maxPerMinute: 30, maxPerHour: 300 },
      CREATE_CONVERSATION: { maxPerMinute: 5, maxPerHour: 50 },
      UPLOAD_ATTACHMENT: { maxPerMinute: 10, maxPerHour: 100 },
    }

    const limit = limits[action]
    const oneMinuteAgo = new Date(Date.now() - 60000)
    const oneHourAgo = new Date(Date.now() - 3600000)

    // Check actions in last minute
    const recentActions = await prisma.messageAuditLog.count({
      where: {
        organizationId,
        userId,
        action,
        createdAt: { gte: oneMinuteAgo },
      },
    })

    if (recentActions >= limit.maxPerMinute) {
      return {
        allowed: false,
        error: `Rate limit exceeded: ${action}`,
        status: 429,
      }
    }

    return { allowed: true }
  } catch (error) {
    console.error("[v0] Rate limit check failed:", error)
    // Don't block on rate limit errors
    return { allowed: true }
  }
}
