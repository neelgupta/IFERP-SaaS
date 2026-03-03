import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    console.log("[v0] Public conference API called with slug:", slug)
    
    const sql = neon(process.env.DATABASE_URL!)

    // Find conference by conferenceCode first, then fall back to slug
    const conferences = await sql`
      SELECT 
        c.id,
        c.name,
        c.slug,
        c."conferenceCode",
        c.description,
        c."shortDescription",
        c."startDate",
        c."endDate",
        c."submissionDeadline",
        c."earlyBirdDeadline",
        c."registrationDeadline",
        c.venue,
        c.city,
        c.country,
        c.address,
        c."isVirtual",
        c."virtualPlatformUrl",
        c."websiteUrl",
        c."contactEmail",
        c."maxAttendees",
        c."currentAttendees",
        c."registrationFee",
        c."earlyBirdFee",
        c.currency,
        c.status,
        c."isPublished",
        c."logoUrl",
        c."bannerUrl",
        c."organizationId",
        o.name as "organizationName",
        o."logoUrl" as "organizationLogo"
      FROM "Conference" c
      LEFT JOIN "Organization" o ON c."organizationId" = o.id
      WHERE (c."conferenceCode" = ${slug} OR c.slug = ${slug})
        AND c."isPublished" = true
        AND c.status IN ('PUBLISHED', 'ONGOING', 'SUBMISSIONS_OPEN')
      LIMIT 1
    `

    console.log("[v0] Query returned conferences count:", conferences.length)
    if (conferences.length > 0) {
      console.log("[v0] Found conference:", conferences[0].name, "status:", conferences[0].status, "isPublished:", conferences[0].isPublished)
    }

    if (conferences.length === 0) {
      console.log("[v0] No conference found for slug:", slug)
      return NextResponse.json(
        { error: "Conference not found or registration is not open" },
        { status: 404 }
      )
    }

    const conference = conferences[0]

    // Fetch registration categories for this conference
    const categories = await sql`
      SELECT 
        id,
        name,
        description,
        "categoryType",
        price,
        "earlyBirdPrice",
        "standardPrice",
        "onSpotPrice",
        currency,
        "isActive",
        "minParticipants",
        "maxParticipants",
        "requiresStudentId",
        "sortOrder"
      FROM "RegistrationCategory"
      WHERE "conferenceId" = ${conference.id}
        AND "isActive" = true
      ORDER BY "sortOrder" ASC, name ASC
    `

    // Determine current pricing tier based on dates
    const now = new Date()
    const earlyBirdDeadline = conference.earlyBirdDeadline
      ? new Date(conference.earlyBirdDeadline)
      : null
    const registrationDeadline = conference.registrationDeadline
      ? new Date(conference.registrationDeadline)
      : null

    let currentTier = "standard"
    if (earlyBirdDeadline && now <= earlyBirdDeadline) {
      currentTier = "early_bird"
    } else if (registrationDeadline && now > registrationDeadline) {
      currentTier = "on_spot"
    }

    return NextResponse.json({
      success: true,
      conference: {
        ...conference,
        currentTier,
      },
      categories,
    })
  } catch (error) {
    console.error("[conference-lookup] Error:", error)
    return NextResponse.json(
      { error: "Failed to fetch conference details" },
      { status: 500 }
    )
  }
}
