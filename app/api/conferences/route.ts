import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { getSession } from "@/lib/auth"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const statusFilter = searchParams.get("status") || "active" // active = ONGOING + UPCOMING
    const month = searchParams.get("month") // 1-12
    const sortBy = searchParams.get("sortBy") || "date" // date, name
    const sortOrder = searchParams.get("sortOrder") || "asc" // asc, desc

    const tenant = await getTenantFromRequest(request)

    if (!sql) {
      // Demo mode - return mock data
      const mockConferences = [
        {
          id: "conf-1",
          name: "International Conference on Machine Learning 2025",
          shortName: "ICML 2025",
          description: "International Conference on Machine Learning",
          startDate: new Date("2025-07-15"),
          endDate: new Date("2025-07-20"),
          submissionDeadline: new Date("2025-05-01"),
          status: "UPCOMING",
          isPublished: true,
          tracks: [],
        },
        {
          id: "conf-2",
          name: "Association for Computational Linguistics 2025",
          shortName: "ACL 2025",
          description: "Annual Meeting of the Association for Computational Linguistics",
          startDate: new Date("2025-08-10"),
          endDate: new Date("2025-08-15"),
          submissionDeadline: new Date("2025-06-01"),
          status: "UPCOMING",
          isPublished: true,
          tracks: [],
        },
      ]
      return NextResponse.json({ conferences: mockConferences })
    }

    // Determine if this is an author (cross-org) or admin (scoped) request
    const session = await getSession()
    const isAuthor = session?.role === "AUTHOR"
    const searchPattern = search ? `%${search}%` : "%"
    const monthNum = month ? parseInt(month) : null

    // Resolve status filter to array of allowed statuses
    const activeStatuses = ['ONGOING', 'UPCOMING', 'SUBMISSIONS_OPEN', 'REGISTRATION_OPEN', 'UNDER_REVIEW', 'IN_PROGRESS']
    const allStatuses = ['DRAFT', 'PUBLISHED', 'SUBMISSIONS_OPEN', 'UNDER_REVIEW', 'REGISTRATION_OPEN', 'IN_PROGRESS', 'ONGOING', 'UPCOMING', 'COMPLETED', 'CANCELLED', 'ARCHIVED']
    let statusValues: string[]
    if (statusFilter === "active") {
      statusValues = activeStatuses
    } else if (statusFilter === "ongoing") {
      statusValues = ['ONGOING', 'IN_PROGRESS']
    } else if (statusFilter === "upcoming") {
      statusValues = ['UPCOMING', 'SUBMISSIONS_OPEN', 'REGISTRATION_OPEN']
    } else if (statusFilter === "completed") {
      statusValues = ['COMPLETED']
    } else {
      // "all" - pass all possible statuses so ANY() always matches
      statusValues = allStatuses
    }

    let conferences
    if (isAuthor || !tenant?.id) {
      // Author / public: show all published conferences, no org scoping
      if (monthNum !== null) {
        conferences = await sql`
          SELECT c.id, c.name, c.slug as "shortName", c."shortDescription" as description,
            c."startDate", c."endDate", c."submissionDeadline", c."reviewDeadline",
            c."registrationDeadline", c."earlyBirdDeadline", c.status, c."isPublished",
            c.city, c.country, c.venue, c."websiteUrl", c.tracks, c."logoUrl", c."bannerUrl"
          FROM "Conference" c
          WHERE c."isPublished" = true
            AND c.status = ANY(${statusValues})
            AND (c.name ILIKE ${searchPattern} OR c."shortDescription" ILIKE ${searchPattern} OR c.slug ILIKE ${searchPattern})
            AND EXTRACT(MONTH FROM c."startDate") = ${monthNum}
          ORDER BY c."startDate" ASC
        `
      } else {
        conferences = await sql`
          SELECT c.id, c.name, c.slug as "shortName", c."shortDescription" as description,
            c."startDate", c."endDate", c."submissionDeadline", c."reviewDeadline",
            c."registrationDeadline", c."earlyBirdDeadline", c.status, c."isPublished",
            c.city, c.country, c.venue, c."websiteUrl", c.tracks, c."logoUrl", c."bannerUrl"
          FROM "Conference" c
          WHERE c."isPublished" = true
            AND c.status = ANY(${statusValues})
            AND (c.name ILIKE ${searchPattern} OR c."shortDescription" ILIKE ${searchPattern} OR c.slug ILIKE ${searchPattern})
          ORDER BY c."startDate" ASC
        `
      }
    } else {
      // Admin / Event Ops: scoped to organization
      if (monthNum !== null) {
        conferences = await sql`
          SELECT c.id, c.name, c.slug as "shortName", c."shortDescription" as description,
            c."startDate", c."endDate", c."submissionDeadline", c."reviewDeadline",
            c."registrationDeadline", c."earlyBirdDeadline", c.status, c."isPublished",
            c.city, c.country, c.venue, c."websiteUrl", c.tracks, c."logoUrl", c."bannerUrl"
          FROM "Conference" c
          WHERE c."organizationId" = ${tenant.id}
            AND c."isPublished" = true
            AND c.status = ANY(${statusValues})
            AND (c.name ILIKE ${searchPattern} OR c."shortDescription" ILIKE ${searchPattern} OR c.slug ILIKE ${searchPattern})
            AND EXTRACT(MONTH FROM c."startDate") = ${monthNum}
          ORDER BY c."startDate" ASC
        `
      } else {
        conferences = await sql`
          SELECT c.id, c.name, c.slug as "shortName", c."shortDescription" as description,
            c."startDate", c."endDate", c."submissionDeadline", c."reviewDeadline",
            c."registrationDeadline", c."earlyBirdDeadline", c.status, c."isPublished",
            c.city, c.country, c.venue, c."websiteUrl", c.tracks, c."logoUrl", c."bannerUrl"
          FROM "Conference" c
          WHERE c."organizationId" = ${tenant.id}
            AND c."isPublished" = true
            AND c.status = ANY(${statusValues})
            AND (c.name ILIKE ${searchPattern} OR c."shortDescription" ILIKE ${searchPattern} OR c.slug ILIKE ${searchPattern})
          ORDER BY c."startDate" ASC
        `
      }
    }

    // Parse tracks JSON if it's a string
    const parsedConferences = conferences.map((conf: Record<string, unknown>) => ({
      ...conf,
      tracks: typeof conf.tracks === "string" ? JSON.parse(conf.tracks as string) : (conf.tracks || []),
    }))

    return NextResponse.json({ conferences: parsedConferences })
  } catch (error) {
    console.error("[v0] Fetch conferences error:", error)
    return NextResponse.json({ conferences: [] }, { status: 200 })
  }
}
