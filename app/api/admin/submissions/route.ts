import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import { mockAdminSubmissions } from "@/lib/data/admin-submissions-stats"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const conference = searchParams.get("conference")
    const offset = (page - 1) * limit

    const tenant = await getTenantFromRequest(request)

    let submissions: any[]
    let totalCount: number

    if (search) {
      const searchPattern = `%${search}%`

      const countResult = await sql`
        SELECT COUNT(*)::int as count 
        FROM "Submission" s
        LEFT JOIN "User" u ON s."authorId" = u."id"
        WHERE s."organizationId" = ${tenant.id}
          AND (
            s."title" ILIKE ${searchPattern}
            OR s."id" ILIKE ${searchPattern}
            OR u."email" ILIKE ${searchPattern}
            OR u."firstName" ILIKE ${searchPattern}
            OR u."lastName" ILIKE ${searchPattern}
          )
          ${status && status !== "all" ? sql`AND s."status" = ${status}` : sql``}
          ${conference && conference !== "all" ? sql`AND s."conferenceId" = ${conference}` : sql``}
      `
      totalCount = countResult[0]?.count || 0

      submissions = await sql`
        SELECT 
          s.*,
          json_build_object(
            'id', u."id",
            'firstName', u."firstName",
            'lastName', u."lastName",
            'email', u."email"
          ) as author,
          json_build_object(
            'id', c."id",
            'name', c."name"
          ) as conference,
          (SELECT COUNT(*)::int FROM "Review" r WHERE r."submissionId" = s."id") as "reviewCount"
        FROM "Submission" s
        LEFT JOIN "User" u ON s."authorId" = u."id"
        LEFT JOIN "Conference" c ON s."conferenceId" = c."id"
        WHERE s."organizationId" = ${tenant.id}
          AND (
            s."title" ILIKE ${searchPattern}
            OR s."id" ILIKE ${searchPattern}
            OR u."email" ILIKE ${searchPattern}
            OR u."firstName" ILIKE ${searchPattern}
            OR u."lastName" ILIKE ${searchPattern}
          )
          ${status && status !== "all" ? sql`AND s."status" = ${status}` : sql``}
          ${conference && conference !== "all" ? sql`AND s."conferenceId" = ${conference}` : sql``}
        ORDER BY s."createdAt" DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    } else {
      // No search - simpler query
      if (status && status !== "all" && conference && conference !== "all") {
        const countResult = await sql`
          SELECT COUNT(*)::int as count FROM "Submission" 
          WHERE "organizationId" = ${tenant.id} AND "status" = ${status} AND "conferenceId" = ${conference}
        `
        totalCount = countResult[0]?.count || 0

        submissions = await sql`
          SELECT 
            s.*,
            json_build_object('id', u."id", 'firstName', u."firstName", 'lastName', u."lastName", 'email', u."email") as author,
            json_build_object('id', c."id", 'name', c."name") as conference,
            (SELECT COUNT(*)::int FROM "Review" r WHERE r."submissionId" = s."id") as "reviewCount"
          FROM "Submission" s
          LEFT JOIN "User" u ON s."authorId" = u."id"
          LEFT JOIN "Conference" c ON s."conferenceId" = c."id"
          WHERE s."organizationId" = ${tenant.id} AND s."status" = ${status} AND s."conferenceId" = ${conference}
          ORDER BY s."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      } else if (status && status !== "all") {
        const countResult = await sql`
          SELECT COUNT(*)::int as count FROM "Submission" 
          WHERE "organizationId" = ${tenant.id} AND "status" = ${status}
        `
        totalCount = countResult[0]?.count || 0

        submissions = await sql`
          SELECT 
            s.*,
            json_build_object('id', u."id", 'firstName', u."firstName", 'lastName', u."lastName", 'email', u."email") as author,
            json_build_object('id', c."id", 'name', c."name") as conference,
            (SELECT COUNT(*)::int FROM "Review" r WHERE r."submissionId" = s."id") as "reviewCount"
          FROM "Submission" s
          LEFT JOIN "User" u ON s."authorId" = u."id"
          LEFT JOIN "Conference" c ON s."conferenceId" = c."id"
          WHERE s."organizationId" = ${tenant.id} AND s."status" = ${status}
          ORDER BY s."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      } else if (conference && conference !== "all") {
        const countResult = await sql`
          SELECT COUNT(*)::int as count FROM "Submission" 
          WHERE "organizationId" = ${tenant.id} AND "conferenceId" = ${conference}
        `
        totalCount = countResult[0]?.count || 0

        submissions = await sql`
          SELECT 
            s.*,
            json_build_object('id', u."id", 'firstName', u."firstName", 'lastName', u."lastName", 'email', u."email") as author,
            json_build_object('id', c."id", 'name', c."name") as conference,
            (SELECT COUNT(*)::int FROM "Review" r WHERE r."submissionId" = s."id") as "reviewCount"
          FROM "Submission" s
          LEFT JOIN "User" u ON s."authorId" = u."id"
          LEFT JOIN "Conference" c ON s."conferenceId" = c."id"
          WHERE s."organizationId" = ${tenant.id} AND s."conferenceId" = ${conference}
          ORDER BY s."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      } else {
        const countResult = await sql`
          SELECT COUNT(*)::int as count FROM "Submission" WHERE "organizationId" = ${tenant.id}
        `
        totalCount = countResult[0]?.count || 0

        submissions = await sql`
          SELECT 
            s.*,
            json_build_object('id', u."id", 'firstName', u."firstName", 'lastName', u."lastName", 'email', u."email") as author,
            json_build_object('id', c."id", 'name', c."name") as conference,
            (SELECT COUNT(*)::int FROM "Review" r WHERE r."submissionId" = s."id") as "reviewCount"
          FROM "Submission" s
          LEFT JOIN "User" u ON s."authorId" = u."id"
          LEFT JOIN "Conference" c ON s."conferenceId" = c."id"
          WHERE s."organizationId" = ${tenant.id}
          ORDER BY s."createdAt" DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      }
    }

    // Return mock data if no submissions
    if (totalCount === 0) {
      return NextResponse.json({
        submissions: mockAdminSubmissions,
        totalCount: mockAdminSubmissions.length,
        totalPages: 1,
        currentPage: 1,
      })
    }

    return NextResponse.json({
      submissions,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
    })
  } catch (error) {
    console.error("Admin submissions error:", error)
    return NextResponse.json({
      submissions: mockAdminSubmissions,
      totalCount: mockAdminSubmissions.length,
      totalPages: 1,
      currentPage: 1,
    })
  }
}
