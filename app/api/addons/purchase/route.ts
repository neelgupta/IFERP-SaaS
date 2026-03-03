import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getTenantFromRequest } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

// GET - Get user's add-on purchases for a submission
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const submissionId = searchParams.get("submissionId")

    if (!submissionId) {
      return NextResponse.json({ error: "Submission ID is required" }, { status: 400 })
    }

    const purchases = await sql`
      SELECT 
        ap.id,
        ap."addOnId",
        ap.quantity,
        ap."unitPrice",
        ap."totalPrice",
        ap.status,
        ap."createdAt",
        a.name as "addOnName",
        a.description as "addOnDescription",
        a.category as "addOnCategory"
      FROM "AddOnPurchase" ap
      JOIN "AddOn" a ON a.id = ap."addOnId"
      WHERE ap."submissionId" = ${submissionId}
        AND ap."userId" = ${session.id}
      ORDER BY ap."createdAt" DESC
    `

    return NextResponse.json({ purchases })
  } catch (error) {
    console.error("Error fetching add-on purchases:", error)
    return NextResponse.json({ error: "Failed to fetch purchases" }, { status: 500 })
  }
}

// POST - Create add-on purchases
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const body = await request.json()

    const { submissionId, conferenceId, items } = body

    if (!submissionId || !conferenceId || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Submission ID, conference ID, and items are required" },
        { status: 400 }
      )
    }

    // Verify submission belongs to user
    const submission = await sql`
      SELECT id FROM "Submission" 
      WHERE id = ${submissionId} AND "userId" = ${session.id}
    `

    if (submission.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Fetch add-on details and validate
    const addOnIds = items.map((item: { addOnId: string }) => item.addOnId)
    const addOns = await sql`
      SELECT id, name, price, currency, "maxQuantity"
      FROM "AddOn"
      WHERE id = ANY(${addOnIds})
        AND "conferenceId" = ${conferenceId}
        AND "isActive" = true
    `

    const addOnMap = new Map(addOns.map((a) => [a.id, a]))

    // Validate all items
    const purchaseItems: Array<{
      id: string
      addOnId: string
      quantity: number
      unitPrice: number
      totalPrice: number
    }> = []
    let totalAmount = 0

    for (const item of items) {
      const addOn = addOnMap.get(item.addOnId)
      if (!addOn) {
        return NextResponse.json(
          { error: `Add-on ${item.addOnId} not found or not available` },
          { status: 400 }
        )
      }

      if (addOn.maxQuantity && item.quantity > addOn.maxQuantity) {
        return NextResponse.json(
          { error: `Maximum quantity for ${addOn.name} is ${addOn.maxQuantity}` },
          { status: 400 }
        )
      }

      const itemTotal = addOn.price * item.quantity
      totalAmount += itemTotal

      purchaseItems.push({
        id: `aop_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        addOnId: item.addOnId,
        quantity: item.quantity,
        unitPrice: addOn.price,
        totalPrice: itemTotal,
      })
    }

    // Create purchases
    for (const item of purchaseItems) {
      await sql`
        INSERT INTO "AddOnPurchase" (
          id, "organizationId", "userId", "submissionId", "conferenceId",
          "addOnId", quantity, "unitPrice", "totalPrice", status,
          "createdAt", "updatedAt"
        ) VALUES (
          ${item.id}, ${tenant.id}, ${session.id}, ${submissionId}, ${conferenceId},
          ${item.addOnId}, ${item.quantity}, ${item.unitPrice}, ${item.totalPrice}, 'pending',
          NOW(), NOW()
        )
      `
    }

    return NextResponse.json({
      success: true,
      purchases: purchaseItems,
      totalAmount,
      message: "Add-ons added to cart. Proceed to payment.",
    })
  } catch (error) {
    console.error("Error creating add-on purchases:", error)
    return NextResponse.json({ error: "Failed to create purchases" }, { status: 500 })
  }
}
