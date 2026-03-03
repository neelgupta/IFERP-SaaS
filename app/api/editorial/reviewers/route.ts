import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { cookies } from "next/headers"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    // Check if user has editorial access - must match UserRole enum values from lib/auth.ts
    if (!["ADMIN", "EDITORIAL", "SUPERADMIN", "REVIEWER"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search") || ""
    const status = searchParams.get("status") || "all"

    // Get all users with REVIEWER role
    const reviewers = await sql`
      SELECT 
        u.id,
        u.name,
        u.email,
        u.expertise,
        u."maxAssignments",
        u."isAvailable",
        u."createdAt",
        u."lastLoginAt",
        (
          SELECT COUNT(*) 
          FROM "Review" r 
          WHERE r."reviewerId" = u.id 
          AND r.status IN ('ASSIGNED', 'IN_PROGRESS')
        ) as "activeAssignments",
        (
          SELECT COUNT(*) 
          FROM "Review" r 
          WHERE r."reviewerId" = u.id 
          AND r.status = 'COMPLETED'
        ) as "completedReviews",
        (
          SELECT ROUND(AVG(r.score)::numeric, 1)
          FROM "Review" r 
          WHERE r."reviewerId" = u.id 
          AND r.status = 'COMPLETED'
          AND r.score IS NOT NULL
        ) as "avgScore"
      FROM "User" u
      WHERE u.role = 'REVIEWER'
      ${search ? sql`AND (
        u.name ILIKE ${'%' + search + '%'} 
        OR u.email ILIKE ${'%' + search + '%'}
        OR u.expertise::text ILIKE ${'%' + search + '%'}
      )` : sql``}
      ORDER BY u.name ASC
    `

    // Transform data for frontend
    const transformedReviewers = reviewers.map((r: any) => {
      const activeAssignments = Number(r.activeAssignments) || 0
      const maxAssignments = r.maxAssignments || 5
      
      // Determine status based on availability and assignments
      let reviewerStatus: "available" | "busy" | "unavailable" = "available"
      if (!r.isAvailable) {
        reviewerStatus = "unavailable"
      } else if (activeAssignments >= maxAssignments) {
        reviewerStatus = "busy"
      }

      return {
        id: r.id,
        name: r.name || "Unknown",
        email: r.email,
        expertise: Array.isArray(r.expertise) ? r.expertise : 
          (typeof r.expertise === 'string' ? JSON.parse(r.expertise || '[]') : []),
        activeAssignments,
        maxAssignments,
        completedReviews: Number(r.completedReviews) || 0,
        avgRating: r.avgScore ? Number(r.avgScore) : null,
        status: reviewerStatus,
        lastActive: r.lastLoginAt ? new Date(r.lastLoginAt).toISOString().split('T')[0] : 
          new Date(r.createdAt).toISOString().split('T')[0],
      }
    })

    // Filter by status if specified
    const filteredReviewers = status === "all" 
      ? transformedReviewers 
      : transformedReviewers.filter((r: any) => r.status === status)

    // Calculate stats
    const stats = {
      total: transformedReviewers.length,
      available: transformedReviewers.filter((r: any) => r.status === "available").length,
      busy: transformedReviewers.filter((r: any) => r.status === "busy").length,
      unavailable: transformedReviewers.filter((r: any) => r.status === "unavailable").length,
    }

    return NextResponse.json({
      reviewers: filteredReviewers,
      stats,
    })
  } catch (error) {
    console.error("Error fetching reviewers:", error)
    return NextResponse.json(
      { error: "Failed to fetch reviewers" },
      { status: 500 }
    )
  }
}

// POST - Invite a new reviewer
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get("session")

    if (!sessionCookie?.value) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const session = JSON.parse(sessionCookie.value)
    
    // Only admins and editors can invite reviewers
    if (!["ADMIN", "EDITOR"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { email, message, expertise = [] } = body

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await sql`
      SELECT id, role FROM "User" WHERE email = ${email}
    `

    if (existingUser.length > 0) {
      // User exists - update role to include reviewer if not already
      if (existingUser[0].role !== 'REVIEWER') {
        await sql`
          UPDATE "User" SET role = 'REVIEWER' WHERE id = ${existingUser[0].id}
        `
      }
      return NextResponse.json({
        success: true,
        message: "User already exists, role updated to reviewer",
        userId: existingUser[0].id,
      })
    }

    // Create a new reviewer invitation (in a real app, would send email)
    // For now, create a pending user
    const newReviewer = await sql`
      INSERT INTO "User" (email, role, expertise, "isAvailable", "maxAssignments")
      VALUES (${email}, 'REVIEWER', ${JSON.stringify(expertise)}, true, 5)
      RETURNING id, email
    `

    // In a real implementation, send invitation email here
    console.log(`Reviewer invitation would be sent to ${email} with message: ${message}`)

    return NextResponse.json({
      success: true,
      message: "Reviewer invitation sent",
      userId: newReviewer[0].id,
    })
  } catch (error) {
    console.error("Error inviting reviewer:", error)
    return NextResponse.json(
      { error: "Failed to invite reviewer" },
      { status: 500 }
    )
  }
}
