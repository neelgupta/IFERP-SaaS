import { NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import { mockReviewers } from "@/lib/data/admin-reviewers-stats"
import { getTenantFromRequest } from "@/lib/api-helpers"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    let tenant
    try {
      tenant = await getTenantFromRequest(request)
    } catch (error) {
      console.log("[v0] Tenant context not available, using mock data")
      return NextResponse.json({ reviewers: mockReviewers })
    }

    const reviewers = await sql`
      SELECT 
        r.*,
        json_build_object(
          'id', u."id",
          'firstName', u."firstName",
          'lastName', u."lastName",
          'email', u."email",
          'avatar', u."avatar"
        ) as user,
        (SELECT COUNT(*)::int FROM "Review" rv WHERE rv."reviewerId" = r."id") as "totalReviewCount",
        (SELECT COUNT(*)::int FROM "Review" rv WHERE rv."reviewerId" = r."id" AND rv."status" = 'COMPLETED') as "completedReviewCount",
        (SELECT COUNT(*)::int FROM "Review" rv WHERE rv."reviewerId" = r."id" AND rv."status" = 'PENDING') as "pendingReviewCount"
      FROM "Reviewer" r
      JOIN "User" u ON r."userId" = u."id"
      WHERE r."organizationId" = ${tenant.id}
      ORDER BY r."createdAt" DESC
    `

    if (reviewers.length === 0) {
      return NextResponse.json({ reviewers: mockReviewers })
    }

    return NextResponse.json({ reviewers })
  } catch (error) {
    console.error("Fetch reviewers error:", error)
    return NextResponse.json({ reviewers: mockReviewers })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const data = await request.json()

    // Check if user exists
    const existingUser = await sql`
      SELECT * FROM "User" WHERE "email" = ${data.email} AND "organizationId" = ${tenant.id}
    `

    let userId: string

    if (existingUser.length > 0) {
      userId = existingUser[0].id

      // Check if already a reviewer
      const existingReviewer = await sql`
        SELECT * FROM "Reviewer" WHERE "userId" = ${userId} AND "organizationId" = ${tenant.id}
      `

      if (existingReviewer.length > 0) {
        return NextResponse.json({ error: "User is already a reviewer" }, { status: 400 })
      }
    } else {
      // Create new user
      const newUser = await sql`
        INSERT INTO "User" (
          "organizationId", "email", "firstName", "lastName", "role", "isActive"
        ) VALUES (
          ${tenant.id}, ${data.email}, ${data.firstName || ""}, ${data.lastName || ""}, 'REVIEWER', true
        )
        RETURNING *
      `
      userId = newUser[0].id
    }

    // Create reviewer profile
    const reviewer = await sql`
      INSERT INTO "Reviewer" (
        "organizationId",
        "userId",
        "expertise",
        "topics",
        "maxAssignments",
        "isActive",
        "isAvailable",
        "invitedAt"
      ) VALUES (
        ${tenant.id},
        ${userId},
        ${JSON.stringify(data.expertise || [])},
        ${JSON.stringify(data.topics || [])},
        ${data.maxAssignments || 5},
        true,
        true,
        NOW()
      )
      RETURNING *
    `

    return NextResponse.json({ success: true, reviewer: reviewer[0] })
  } catch (error) {
    console.error("Create reviewer error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
