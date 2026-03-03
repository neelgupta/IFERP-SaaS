import type { NextRequest } from "next/server"
import { createErrorResponse, createSuccessResponse } from "@/lib/api-helpers"
import { createInvitation, bulkCreateInvitations } from "@/lib/campus-partner/invitations"
import type { InvitationRole } from "@/lib/campus-partner/types"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { campusPartnerId, invitations, role, invitedBy, bulk } = body

    if (!campusPartnerId || !role || !invitedBy) {
      return createErrorResponse("Missing required fields", 400)
    }

    // TODO: Add partner authentication check

    if (bulk && Array.isArray(invitations)) {
      const result = await bulkCreateInvitations(campusPartnerId, invitations, role as InvitationRole, invitedBy)
      return createSuccessResponse(result)
    } else {
      const { email } = body
      if (!email) {
        return createErrorResponse("Email required", 400)
      }

      const invitation = await createInvitation(campusPartnerId, email, role as InvitationRole, invitedBy)
      return createSuccessResponse(invitation, 201)
    }
  } catch (error) {
    console.error("[v0] Create invitation error:", error)
    return createErrorResponse("Failed to create invitation", 500)
  }
}
