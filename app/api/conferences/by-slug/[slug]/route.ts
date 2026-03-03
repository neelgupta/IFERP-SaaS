import { NextResponse } from "next/server"
import { sql } from "@/lib/db"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

    if (!sql) {
      return NextResponse.json({ conference: null, error: "Database not available" }, { status: 500 })
    }

    const conferences = await sql`
      SELECT 
        c.id,
        c.name,
        c.slug,
        c.slug as "shortName",
        c."shortDescription",
        c.description,
        c."startDate",
        c."endDate",
        c."submissionDeadline",
        c."reviewDeadline",
        c."registrationDeadline",
        c."earlyBirdDeadline",
        c.status,
        c."isPublished",
        c.city,
        c.country,
        c.venue,
        c."websiteUrl",
        c.tracks,
        c."logoUrl",
        c."bannerUrl",
        c."registrationFee",
        c."earlyBirdFee",
        c.currency,
        c."organizationId"
      FROM "Conference" c
      WHERE (LOWER(c.slug) = LOWER(${slug}) OR LOWER(c."conferenceCode") = LOWER(${slug}))
      LIMIT 1
    `

    if (conferences.length === 0) {
      return NextResponse.json({ conference: null, error: "Conference not found" }, { status: 404 })
    }

    const conf = conferences[0]

    // Parse tracks if stored as string
    const tracks = typeof conf.tracks === "string" ? JSON.parse(conf.tracks) : (conf.tracks || [])

    // Fetch registration categories for this conference
    const categories = await sql`
      SELECT 
        id,
        name,
        "earlyBirdPriceVirtual",
        "standardPriceVirtual",
        "onSpotPriceVirtual",
        "earlyBirdPriceInPerson",
        "standardPriceInPerson",
        "onSpotPriceInPerson",
        "isActive"
      FROM "RegistrationCategory"
      WHERE "conferenceId" = ${conf.id}
        AND "isActive" = true
      ORDER BY name ASC
    `

    // Determine current pricing tier based on dates
    const now = new Date()
    const earlyBirdDeadline = conf.earlyBirdDeadline
      ? new Date(conf.earlyBirdDeadline)
      : null
    const registrationDeadline = conf.registrationDeadline
      ? new Date(conf.registrationDeadline)
      : null

    let currentTier = "standard"
    if (earlyBirdDeadline && now <= earlyBirdDeadline) {
      currentTier = "early_bird"
    } else if (registrationDeadline && now > registrationDeadline) {
      currentTier = "on_spot"
    }

    // Fetch exchange rate for currency conversion (USD to INR)
    let exchangeRate = 83.0
    try {
      const rateRows = await sql`
        SELECT rate FROM "ExchangeRate"
        WHERE "organizationId" = ${conf.organizationId || conf.id}
          AND "fromCurrency" = 'USD'
          AND "toCurrency" = 'INR'
        ORDER BY "createdAt" DESC
        LIMIT 1
      `
      if (rateRows.length > 0 && rateRows[0].rate) {
        exchangeRate = parseFloat(rateRows[0].rate)
      }
    } catch (e) {
      // Fallback to default rate
    }

    return NextResponse.json({
      conference: {
        ...conf,
        tracks: tracks.map((t: Record<string, string>, i: number) => ({
          id: t.id || `track-${i}`,
          name: t.name || t.label || `Track ${i + 1}`,
        })),
        currentTier,
      },
      categories,
      exchangeRate,
    })
  } catch (error) {
    console.error("Fetch conference by slug error:", error)
    return NextResponse.json({ conference: null, error: "Failed to fetch conference" }, { status: 500 })
  }
}
