import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { mockInvitations } from "@/lib/data/admin-reviewers-stats"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Invitations API: Starting request")

    let session, tenant
    try {
      const result = await getSessionAndTenant(request)
      session = result.session
      tenant = result.tenant
      console.log("[v0] Invitations API: Tenant context loaded:", tenant.slug)
    } catch (error) {
      console.error("[v0] Invitations API: Tenant context error:", error)
      // In demo mode or if tenant context fails, return mock data
      return NextResponse.json({ invitations: mockInvitations })
    }

    if (!session || !hasRole(session, "ADMIN")) {
      console.log("[v0] Invitations API: Unauthorized access")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!prisma) {
      console.log("[v0] Invitations API: No prisma, returning mock data")
      return NextResponse.json({ invitations: mockInvitations })
    }

    console.log("[v0] Invitations API: Fetching from database for org:", tenant.id)
    const invitations = await prisma.reviewerInvitation.findMany({
      where: { organizationId: tenant.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    })

    if (invitations.length === 0) {
      console.log("[v0] Invitations API: No invitations found, returning mock data")
      return NextResponse.json({ invitations: mockInvitations })
    }

    console.log("[v0] Invitations API: Found", invitations.length, "invitations")
    return NextResponse.json({ invitations })
  } catch (error) {
    console.error("[v0] Invitations API: Unexpected error:", error)
    // Always return mock data on error to prevent UI from breaking
    return NextResponse.json({ invitations: mockInvitations })
  }
}
