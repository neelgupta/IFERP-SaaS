import { prisma } from "@/lib/db"

/**
 * Middleware to check newsletter feature access
 */
export async function checkNewsletterAccess(userId: string, organizationId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        hasNewsletterAccess: true,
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

    if (user.organizationId !== organizationId) {
      return {
        allowed: false,
        error: "Organization mismatch",
        status: 403,
      }
    }

    if (user.role === "ADMIN") {
      return { allowed: true }
    }

    if (!user.hasNewsletterAccess) {
      return {
        allowed: false,
        error: "Newsletter access not enabled",
        status: 403,
      }
    }

    return { allowed: true }
  } catch (error) {
    console.error("[v0] Newsletter access check failed:", error)
    return {
      allowed: false,
      error: "Access check failed",
      status: 500,
    }
  }
}
