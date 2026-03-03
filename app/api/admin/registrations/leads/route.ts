import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { maskEmail, maskPhone } from "@/lib/messaging/data-masking"

function parseServices(metadata: unknown): string[] {
  try {
    if (!metadata) return []
    const meta = typeof metadata === "string" ? JSON.parse(metadata) : metadata
    if (meta && Array.isArray(meta.selectedServices)) {
      return meta.selectedServices
    }
    return []
  } catch (_e) {
    return []
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Sales team and admin can access
    if (!hasRole(session, "ADMIN") && session.role !== "SALES_TEAM") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const isSalesTeam = session.role === "SALES_TEAM"
    const tenant = await getTenantFromRequest(request)
    const orgId = tenant.id

    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search") || ""
    const status = searchParams.get("status") || ""
    const type = searchParams.get("type") || ""
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "25")
    const offset = (page - 1) * limit

    const includeRegistrations = !type || type === "registration"
    const includeSubmissions = !type || type === "submission"

    const searchPattern = search ? `%${search}%` : ""

    // 1. Fetch registration leads
    let registrationLeads: Record<string, unknown>[] = []
    let registrationCount = 0

    if (includeRegistrations) {
      try {
        if (search && status) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            WHERE r."organizationId" = ${orgId}
              AND r.status = ${status}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
          `
          registrationCount = Number(countResult[0]?.total || 0)

          registrationLeads = await sql`
            SELECT r.id, r."registrationNumber", r.status, r."registrationType", r."isPaid",
              r."referralSource", r."utmSource", r."utmMedium", r."utmCampaign", r."createdAt",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName", rc.name as "categoryName", 'registration' as "leadType"
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            LEFT JOIN "Conference" c ON r."conferenceId" = c.id
            LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
            WHERE r."organizationId" = ${orgId}
              AND r.status = ${status}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
            ORDER BY r."createdAt" DESC
          `
        } else if (search) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            WHERE r."organizationId" = ${orgId}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
          `
          registrationCount = Number(countResult[0]?.total || 0)

          registrationLeads = await sql`
            SELECT r.id, r."registrationNumber", r.status, r."registrationType", r."isPaid",
              r."referralSource", r."utmSource", r."utmMedium", r."utmCampaign", r."createdAt",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName", rc.name as "categoryName", 'registration' as "leadType"
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            LEFT JOIN "Conference" c ON r."conferenceId" = c.id
            LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
            WHERE r."organizationId" = ${orgId}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
            ORDER BY r."createdAt" DESC
          `
        } else if (status) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Registration" r
            WHERE r."organizationId" = ${orgId} AND r.status = ${status}
          `
          registrationCount = Number(countResult[0]?.total || 0)

          registrationLeads = await sql`
            SELECT r.id, r."registrationNumber", r.status, r."registrationType", r."isPaid",
              r."referralSource", r."utmSource", r."utmMedium", r."utmCampaign", r."createdAt",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName", rc.name as "categoryName", 'registration' as "leadType"
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            LEFT JOIN "Conference" c ON r."conferenceId" = c.id
            LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
            WHERE r."organizationId" = ${orgId} AND r.status = ${status}
            ORDER BY r."createdAt" DESC
          `
        } else {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Registration" r
            WHERE r."organizationId" = ${orgId}
          `
          registrationCount = Number(countResult[0]?.total || 0)

          registrationLeads = await sql`
            SELECT r.id, r."registrationNumber", r.status, r."registrationType", r."isPaid",
              r."referralSource", r."utmSource", r."utmMedium", r."utmCampaign", r."createdAt",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName", rc.name as "categoryName", 'registration' as "leadType"
            FROM "Registration" r
            LEFT JOIN "User" u ON r."userId" = u.id
            LEFT JOIN "Conference" c ON r."conferenceId" = c.id
            LEFT JOIN "RegistrationCategory" rc ON r."categoryId" = rc.id
            WHERE r."organizationId" = ${orgId}
            ORDER BY r."createdAt" DESC
          `
        }
      } catch (e) {
        console.error("Registration leads query error:", e)
      }
    }

    // 2. Fetch submission leads
    let submissionLeads: Record<string, unknown>[] = []
    let submissionCount = 0

    if (includeSubmissions) {
      try {
        if (search && status) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            WHERE s."organizationId" = ${orgId}
              AND s.status = ${status}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
          `
          submissionCount = Number(countResult[0]?.total || 0)

          submissionLeads = await sql`
            SELECT s.id, s."submissionNumber" as "registrationNumber", s.status,
              s.title as "paperTitle", s."paperType" as "categoryName", s.track as "trackName",
              s."fileUrl", s."fileName", s.metadata,
              s."createdAt", 'submission' as "leadType",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName"
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            LEFT JOIN "Conference" c ON s."conferenceId" = c.id
            WHERE s."organizationId" = ${orgId}
              AND s.status = ${status}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
            ORDER BY s."createdAt" DESC
          `
        } else if (search) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            WHERE s."organizationId" = ${orgId}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
          `
          submissionCount = Number(countResult[0]?.total || 0)

          submissionLeads = await sql`
            SELECT s.id, s."submissionNumber" as "registrationNumber", s.status,
              s.title as "paperTitle", s."paperType" as "categoryName", s.track as "trackName",
              s."fileUrl", s."fileName", s.metadata,
              s."createdAt", 'submission' as "leadType",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName"
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            LEFT JOIN "Conference" c ON s."conferenceId" = c.id
            WHERE s."organizationId" = ${orgId}
              AND (u."firstName" ILIKE ${searchPattern} OR u."lastName" ILIKE ${searchPattern} OR u.affiliation ILIKE ${searchPattern} OR u.country ILIKE ${searchPattern})
            ORDER BY s."createdAt" DESC
          `
        } else if (status) {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Submission" s
            WHERE s."organizationId" = ${orgId} AND s.status = ${status}
          `
          submissionCount = Number(countResult[0]?.total || 0)

          submissionLeads = await sql`
            SELECT s.id, s."submissionNumber" as "registrationNumber", s.status,
              s.title as "paperTitle", s."paperType" as "categoryName", s.track as "trackName",
              s."fileUrl", s."fileName", s.metadata,
              s."createdAt", 'submission' as "leadType",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName"
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            LEFT JOIN "Conference" c ON s."conferenceId" = c.id
            WHERE s."organizationId" = ${orgId} AND s.status = ${status}
            ORDER BY s."createdAt" DESC
          `
        } else {
          const countResult = await sql`
            SELECT COUNT(*)::int as total
            FROM "Submission" s
            WHERE s."organizationId" = ${orgId}
          `
          submissionCount = Number(countResult[0]?.total || 0)

          submissionLeads = await sql`
            SELECT s.id, s."submissionNumber" as "registrationNumber", s.status,
              s.title as "paperTitle", s."paperType" as "categoryName", s.track as "trackName",
              s."fileUrl", s."fileName", s.metadata,
              s."createdAt", 'submission' as "leadType",
              u."firstName", u."lastName", u.email, u.phone, u.affiliation, u.country,
              c.name as "conferenceName"
            FROM "Submission" s
            LEFT JOIN "User" u ON s."authorId" = u.id
            LEFT JOIN "Conference" c ON s."conferenceId" = c.id
            WHERE s."organizationId" = ${orgId}
            ORDER BY s."createdAt" DESC
          `
        }
      } catch (e) {
        console.error("Submission leads query error:", e)
      }
    }

    // 3. Merge and paginate
    const allLeads = [...registrationLeads, ...submissionLeads].sort(
      (a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
    )
    const totalCombined = registrationCount + submissionCount
    const paginatedLeads = allLeads.slice(offset, offset + limit)

    // 4. Mask data for sales team
    const leads = paginatedLeads.map((r) => ({
      id: r.id,
      registrationNumber: r.registrationNumber,
      firstName: r.firstName,
      lastName: r.lastName,
      email: isSalesTeam ? maskEmail(r.email as string) : r.email,
      phone: isSalesTeam ? maskPhone(r.phone as string) : r.phone,
      affiliation: r.affiliation,
      country: r.country,
      status: r.status,
      registrationType: r.registrationType || null,
      isPaid: r.isPaid || false,
      referralSource: r.referralSource || null,
      utmSource: r.utmSource || null,
      utmMedium: r.utmMedium || null,
      utmCampaign: r.utmCampaign || null,
      conferenceName: r.conferenceName,
      categoryName: r.categoryName || null,
      createdAt: r.createdAt,
      leadType: r.leadType,
      paperTitle: r.paperTitle || null,
      trackName: r.trackName || null,
      fileUrl: r.fileUrl ?? null,
      fileName: r.fileName ?? null,
      services: parseServices(r.metadata),
    }))

    // 5. Source breakdown
    let sourceBreakdown: Record<string, unknown>[] = []
    try {
      sourceBreakdown = await sql`
        SELECT source, SUM(cnt)::int as "count"
        FROM (
          SELECT COALESCE(r."referralSource", 'Direct') as source, COUNT(*) as cnt
          FROM "Registration" r
          WHERE r."organizationId" = ${orgId}
          GROUP BY r."referralSource"
          UNION ALL
          SELECT 'Paper Submission' as source, COUNT(*) as cnt
          FROM "Submission" s
          WHERE s."organizationId" = ${orgId}
        ) combined
        GROUP BY source
        ORDER BY "count" DESC
        LIMIT 10
      `
    } catch (e) {
      console.error("Source breakdown query error:", e)
    }

    // 6. Campaign breakdown
    let campaignBreakdown: Record<string, unknown>[] = []
    try {
      campaignBreakdown = await sql`
        SELECT
          COALESCE(r."utmCampaign", 'None') as campaign,
          COALESCE(r."utmSource", 'Unknown') as source,
          COUNT(*)::int as "count"
        FROM "Registration" r
        WHERE r."organizationId" = ${orgId}
          AND r."utmCampaign" IS NOT NULL
        GROUP BY r."utmCampaign", r."utmSource"
        ORDER BY "count" DESC
        LIMIT 10
      `
    } catch (e) {
      console.error("Campaign breakdown query error:", e)
    }

    // 7. Stats
    let regTotal = 0, regConfirmed = 0, regPending = 0, regPaid = 0
    let subTotal = 0, subPending = 0
    try {
      const regStatsRows = await sql`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE r.status = 'CONFIRMED')::int as confirmed,
          COUNT(*) FILTER (WHERE r.status = 'PENDING')::int as pending,
          COUNT(*) FILTER (WHERE r."isPaid" = true)::int as paid
        FROM "Registration" r
        WHERE r."organizationId" = ${orgId}
      `
      if (regStatsRows[0]) {
        regTotal = Number(regStatsRows[0].total || 0)
        regConfirmed = Number(regStatsRows[0].confirmed || 0)
        regPending = Number(regStatsRows[0].pending || 0)
        regPaid = Number(regStatsRows[0].paid || 0)
      }
    } catch (e) {
      console.error("Reg stats query error:", e)
    }

    try {
      const subStatsRows = await sql`
        SELECT
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE s.status IN ('SUBMITTED', 'UNDER_REVIEW'))::int as pending
        FROM "Submission" s
        WHERE s."organizationId" = ${orgId}
      `
      if (subStatsRows[0]) {
        subTotal = Number(subStatsRows[0].total || 0)
        subPending = Number(subStatsRows[0].pending || 0)
      }
    } catch (e) {
      console.error("Sub stats query error:", e)
    }

    return NextResponse.json({
      leads,
      total: totalCombined,
      page,
      limit,
      sourceBreakdown,
      campaignBreakdown,
      stats: {
        total: regTotal + subTotal,
        registrations: regTotal,
        submissions: subTotal,
        confirmed: regConfirmed,
        pending: regPending + subPending,
        paid: regPaid,
      },
    })
  } catch (error) {
    console.error("Error fetching registration leads:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
