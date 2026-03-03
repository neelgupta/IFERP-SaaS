import type { NextRequest } from "next/server"
import { createErrorResponse, createSuccessResponse } from "@/lib/api-helpers"
import { getBenefitUsage } from "@/lib/campus-partner/benefits"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const partnerId = searchParams.get("partnerId")

    if (!partnerId) {
      return createErrorResponse("Partner ID required", 400)
    }

    // TODO: Add partner authentication check here

    const usage = await getBenefitUsage(partnerId)

    return createSuccessResponse({ benefits: usage })
  } catch (error) {
    console.error("[v0] Get benefit usage error:", error)
    return createErrorResponse("Failed to get benefit usage", 500)
  }
}
