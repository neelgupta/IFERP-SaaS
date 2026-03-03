import { neon } from "@neondatabase/serverless"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"

const sql = neon(process.env.DATABASE_URL!)

function generateOrderId(): string {
  return `ORD-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: submissionId } = await params
    const authHeader = request.headers.get("Authorization")
    const sessionToken = authHeader?.replace("Bearer ", "")

    if (!sessionToken) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    // Verify session
    const sessions = await sql`
      SELECT cs.*, sa.email as "authorEmail", sa.id as "authorId"
      FROM "CoAuthorSession" cs
      JOIN "SubmissionAuthor" sa ON cs."submissionAuthorId" = sa.id
      WHERE cs."sessionToken" = ${sessionToken}
        AND cs."expiresAt" > NOW()
    `

    if (sessions.length === 0) {
      return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 })
    }

    const session = sessions[0]

    // Verify co-author has payment permission
    const authorAccess = await sql`
      SELECT * FROM "SubmissionAuthor"
      WHERE "submissionId" = ${submissionId}
        AND email = ${session.authorEmail}
        AND "canMakePayment" = true
    `

    if (authorAccess.length === 0) {
      return NextResponse.json(
        { error: "You do not have permission to make payment for this submission" },
        { status: 403 }
      )
    }

    const author = authorAccess[0]

    // Get submission, conference details, and lead author's userId
    const submissions = await sql`
      SELECT s.*, c.id as "conferenceId", c."organizationId",
        s."userId" as "leadAuthorUserId"
      FROM "Submission" s
      JOIN "Conference" c ON s."conferenceId" = c.id
      WHERE s.id = ${submissionId}
    `

    if (submissions.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const submission = submissions[0]

    // Check if submission is accepted
    if (submission.status !== 'ACCEPTED') {
      return NextResponse.json(
        { error: "Payment is only available for accepted submissions" },
        { status: 400 }
      )
    }

    // Check if already paid
    const existingPayments = await sql`
      SELECT * FROM "Payment"
      WHERE "submissionId" = ${submissionId}
        AND status = 'COMPLETED'
    `

    if (existingPayments.length > 0) {
      return NextResponse.json(
        { error: "This submission has already been paid for" },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { paymentMethod, billingInfo, registrationCategoryId } = body

    // Get pricing from RegistrationCategory for this conference
    let amount = 0
    let currency = 'INR'
    let categoryName = 'Conference Registration'

    if (registrationCategoryId) {
      const categories = await sql`
        SELECT name, price, "earlyBirdPrice", "earlyBirdDeadline", currency
        FROM "RegistrationCategory"
        WHERE id = ${registrationCategoryId}
          AND "conferenceId" = ${submission.conferenceId}
          AND "isActive" = true
      `
      if (categories.length > 0) {
        const cat = categories[0]
        categoryName = cat.name
        currency = cat.currency || 'INR'
        // Use early bird price if applicable
        const isEarlyBird = cat.earlyBirdPrice && cat.earlyBirdDeadline && new Date(cat.earlyBirdDeadline) > new Date()
        amount = isEarlyBird ? Number(cat.earlyBirdPrice) : Number(cat.price)
      }
    }

    if (amount <= 0) {
      // Fallback: get the first active registration category for this conference
      const defaultCategories = await sql`
        SELECT name, price, "earlyBirdPrice", "earlyBirdDeadline", currency
        FROM "RegistrationCategory"
        WHERE "conferenceId" = ${submission.conferenceId}
          AND "isActive" = true
          AND "allowedForPaperPresentation" = true
        ORDER BY "sortOrder" ASC
        LIMIT 1
      `
      if (defaultCategories.length > 0) {
        const cat = defaultCategories[0]
        categoryName = cat.name
        currency = cat.currency || 'INR'
        const isEarlyBird = cat.earlyBirdPrice && cat.earlyBirdDeadline && new Date(cat.earlyBirdDeadline) > new Date()
        amount = isEarlyBird ? Number(cat.earlyBirdPrice) : Number(cat.price)
      }
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: "No registration category or pricing found for this conference" },
        { status: 400 }
      )
    }

    const orderId = generateOrderId()

    // Create payment record matching actual Payment table schema
    const payments = await sql`
      INSERT INTO "Payment" (
        id, "organizationId", "userId", "conferenceId",
        amount, currency, status, "paymentType", "paymentMethod",
        description, "gatewayResponse", metadata,
        "paidByCoAuthorId", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        ${submission.organizationId},
        ${session.authorId},
        ${submission.conferenceId},
        ${amount},
        ${currency},
        'PENDING',
        'REGISTRATION',
        ${paymentMethod || 'ccavenue'},
        ${`${categoryName} - Co-author payment for submission ${submissionId}`},
        ${JSON.stringify({ billingInfo })},
        ${JSON.stringify({ orderId, submissionId, coAuthorId: author.id, registrationCategoryId, categoryName })},
        ${author.id},
        NOW(),
        NOW()
      )
      RETURNING *
    `

    const payment = payments[0]

    // For bank transfer, return bank details
    if (paymentMethod === "bank_transfer") {
      return NextResponse.json({
        success: true,
        paymentId: payment.id,
        orderId,
        amount: payment.amount,
        currency: payment.currency,
        categoryName,
        bankDetails: {
          bankName: "HDFC Bank",
          accountNumber: "50100123456789",
          ifscCode: "HDFC0001234",
          accountName: "IFERP Conference Services",
          reference: orderId,
        },
      })
    }

    // For CCAvenue, generate payment URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const paymentUrl = `${baseUrl}/api/payments/ccavenue/initiate?orderId=${orderId}&coauthor=true`

    return NextResponse.json({
      success: true,
      paymentId: payment.id,
      orderId,
      amount: payment.amount,
      categoryName,
      paymentUrl,
    })
  } catch (error) {
    console.error("Error creating co-author payment:", error)
    return NextResponse.json(
      { error: "Failed to create payment" },
      { status: 500 }
    )
  }
}
