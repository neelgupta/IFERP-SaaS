import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

function generateRegistrationNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `REG-${timestamp}-${random}`
}

export async function POST(request: NextRequest) {
  try {
    const sql = neon(process.env.DATABASE_URL!)
    const body = await request.json()

    const {
      conferenceId,
      organizationId,
      slug,
      formData,
      totalAmount,
      currency,
    } = body

    if (!conferenceId || !organizationId || !formData) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Try to get the logged-in user (optional at this stage)
    let userId: string | null = null
    try {
      const session = await getSession()
      if (session?.id) {
        userId = session.id
      }
    } catch {
      // User not logged in -- registration can still proceed
    }

    // Map frontend lowercase values to DB uppercase enums
    const participationModeMap: Record<string, string> = {
      in_person: "IN_PERSON",
      virtual: "VIRTUAL",
    }

    const presentationTypeMap: Record<string, string> = {
      listener: "LISTENER",
      speaker: "PLENARY_SPEAKER",
    }

    const pricingTierMap: Record<string, string> = {
      early_bird: "EARLY_BIRD",
      standard: "STANDARD",
      on_spot: "ON_SPOT",
    }

    // Determine registrationType based on category + presentation
    let registrationType = "ATTENDEE"
    if (formData.presentationType === "speaker") {
      registrationType = "SPEAKER"
    } else if (formData.categoryId) {
      // Fetch category to get categoryType
      const catRows = await sql`
        SELECT "categoryType" FROM "RegistrationCategory" WHERE id = ${formData.categoryId}
      `
      if (catRows.length > 0) {
        const catType = catRows[0].categoryType
        if (catType === "student" || catType === "group_student") {
          registrationType = "STUDENT"
        } else if (catType === "delegate" || catType === "group_delegate") {
          registrationType = "DELEGATE"
        }
      }
    }

    const registrationNumber = generateRegistrationNumber()

    const participationMode =
      participationModeMap[formData.participationMode] || "IN_PERSON"
    const presentationType =
      presentationTypeMap[formData.presentationType] || "LISTENER"
    const pricingTier =
      pricingTierMap[formData.pricingTier] || "STANDARD"

    // Calculate unit price
    const unitPrice =
      totalAmount && formData.groupSize
        ? Math.round(totalAmount / formData.groupSize)
        : 0

    // Create Registration record
    const regRows = await sql`
      INSERT INTO "Registration" (
        "userId", "conferenceId", "organizationId", "categoryId",
        "registrationNumber", "registrationType", "participationMode",
        "presentationType", "status", "registrationStep", "isPaid",
        "pricingTier", "unitPrice", "totalAmount", "currency",
        "groupSize", "referralSource", "utmSource", "utmMedium",
        "utmCampaign", "metadata"
      ) VALUES (
        ${userId}, ${conferenceId}, ${organizationId}, ${formData.categoryId || null},
        ${registrationNumber}, ${registrationType}, ${participationMode},
        ${presentationType}, 'PENDING', 7, false,
        ${pricingTier}, ${unitPrice}, ${totalAmount || 0}, ${currency || "INR"},
        ${formData.groupSize || 1}, ${formData.referralSource || null},
        ${formData.utmSource || null}, ${formData.utmMedium || null},
        ${formData.utmCampaign || null},
        ${JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          phoneCountryCode: formData.phoneCountryCode,
          whatsappNumber: formData.whatsappNumber,
          whatsappCountryCode: formData.whatsappCountryCode,
          affiliation: formData.affiliation,
          country: formData.country,
          conferenceSlug: slug,
        })}::jsonb
      )
      RETURNING id, "registrationNumber"
    `

    const registration = regRows[0]

    // Insert participants
    if (formData.participants && formData.participants.length > 0) {
      for (const participant of formData.participants) {
        if (participant.fullName) {
          await sql`
            INSERT INTO "RegistrationParticipant" (
              "registrationId", "fullName", "email", "phone",
              "phoneCountryCode", "whatsappNumber", "whatsappCountryCode",
              "sameWhatsappAsPhone"
            ) VALUES (
              ${registration.id}, ${participant.fullName}, ${participant.email || null},
              ${participant.phone || null}, ${participant.phoneCountryCode || "+91"},
              ${participant.whatsappNumber || null}, ${participant.whatsappCountryCode || "+91"},
              ${participant.sameWhatsappAsPhone || false}
            )
          `
        }
      }
    }

    // For now, return the registration ID. Payment gateway integration 
    // will redirect the user to PayPal/CCAvenue in Phase 2.5
    return NextResponse.json({
      success: true,
      registrationId: registration.id,
      registrationNumber: registration.registrationNumber,
      message: "Registration created successfully. Redirecting to payment...",
      // paymentUrl will be set when payment gateway is wired
      paymentUrl: null,
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create registration",
      },
      { status: 500 }
    )
  }
}
