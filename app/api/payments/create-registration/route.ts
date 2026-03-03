import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { syncRegistrationToZoho } from "@/lib/zoho-sync"

export async function POST(request: NextRequest) {
  try {
    const sql = neon(process.env.DATABASE_URL!)
    const body = await request.json()

    const {
      conferenceId,
      organizationId,
      fullName,
      email,
      phone,
      country,
      affiliation,
      participationMode,
      categoryId,
      categoryName,
      pricingTier,
      totalAmount,
      currency,
      groupSize,
      participants,
      paymentMethod,
    } = body

    if (!conferenceId || !email || !fullName) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Generate registration number
    const confRows = await sql`
      SELECT "conferenceCode", slug FROM "Conference" WHERE id = ${conferenceId} LIMIT 1
    `
    const confCode = confRows[0]?.conferenceCode || confRows[0]?.slug?.toUpperCase() || "REG"
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase()
    const registrationNumber = `${confCode}-${randomPart}`

    // Generate order ID for payment
    const timestamp = Date.now().toString(36).toUpperCase()
    const orderId = `ORD-${timestamp}-${randomPart}`

    // Determine registration type
    const regType = categoryName?.toLowerCase().includes("student") ? "STUDENT" : "ATTENDEE"

    // Calculate unit price
    const unitPrice = groupSize > 0 ? totalAmount / groupSize : totalAmount

    // Create registration record (user info stored in metadata + RegistrationParticipant)
    const registrations = await sql`
      INSERT INTO "Registration" (
        id, "organizationId", "conferenceId",
        "registrationNumber", "registrationType", status,
        "totalAmount", "unitPrice", currency,
        "categoryId", "pricingTier", "participationMode",
        "groupSize",
        metadata,
        "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${organizationId},
        ${conferenceId},
        ${registrationNumber},
        ${regType},
        'PENDING',
        ${totalAmount},
        ${unitPrice},
        ${currency || "INR"},
        ${categoryId || null},
        ${pricingTier || "standard"},
        ${participationMode || "virtual"},
        ${groupSize || 1},
        ${JSON.stringify({
          fullName,
          email,
          phone: phone || "",
          country: country || "",
          affiliation: affiliation || "",
          categoryName,
          participants: participants || [],
          paymentMethod,
        })},
        NOW(),
        NOW()
      )
      RETURNING id, "registrationNumber"
    `

    // Create the primary participant record
    const registration = registrations[0]
    const [firstName, ...lastParts] = fullName.split(" ")
    const lastName = lastParts.join(" ") || ""

    await sql`
      INSERT INTO "RegistrationParticipant" (
        id, "registrationId", "organizationId", "conferenceId",
        "fullName", email, phone,
        "isPrimary", "participantOrder",
        metadata,
        "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid()::text,
        ${registration.id},
        ${organizationId},
        ${conferenceId},
        ${fullName},
        ${email},
        ${phone || ""},
        true,
        1,
        ${JSON.stringify({ country: country || "", affiliation: affiliation || "" })},
        NOW(),
        NOW()
      )
    `

    // Fire-and-forget: Sync to Zoho CRM
    syncRegistrationToZoho(organizationId, {
      id: registration.id,
      registrationNumber: registration.registrationNumber,
      status: "PENDING",
      fullName,
      email,
      phone: phone || "",
      country: country || "",
      affiliation: affiliation || "",
      conferenceName: confCode,
      amount: totalAmount,
      currency: currency || "INR",
    })

    return NextResponse.json({
      registrationId: registration.id,
      registrationNumber: registration.registrationNumber,
      orderId,
      slug: confRows[0]?.slug || "",
    })
  } catch (error: any) {
    console.error("Create registration error:", error?.message || error)
    return NextResponse.json({ error: `Failed to create registration: ${error?.message || "Unknown error"}` }, { status: 500 })
  }
}
