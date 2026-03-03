import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db"
import { getRequestContext, createErrorResponse, createSuccessResponse } from "@/lib/api-helpers"
import { hasAnyRole } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const { session, organizationId } = await getRequestContext(request)

    if (!hasAnyRole(session, ["ADMIN"])) {
      return createErrorResponse("Unauthorized", 403)
    }

    const partners = await prisma.campusPartner.findMany({
      where: {
        organizationId,
        status: { in: ["ACTIVE", "SUSPENDED"] },
      },
      include: {
        _count: {
          select: {
            faculty: true,
            students: true,
            publications: true,
          },
        },
      },
      orderBy: { institutionName: "asc" },
    })

    return createSuccessResponse({ partners })
  } catch (error) {
    console.error("[v0] Get partners error:", error)
    return createErrorResponse("Failed to get partners", 500)
  }
}
