import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// GET - Fetch user's invoices
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const paymentId = searchParams.get("paymentId")

    let query = `
      SELECT 
        i.*,
        p.amount as payment_amount,
        p.currency as payment_currency,
        p.status as payment_status,
        p.paid_at,
        c.name as conference_name,
        c.start_date as conference_date
      FROM "Invoice" i
      LEFT JOIN "Payment" p ON i.payment_id = p.id
      LEFT JOIN "Conference" c ON p.conference_id = c.id
      WHERE i.user_id = $1
    `
    const params: any[] = [session.id]

    if (paymentId) {
      query += ` AND i.payment_id = $2`
      params.push(paymentId)
    }

    query += ` ORDER BY i.created_at DESC`

    const invoices = await sql(query, params)

    return NextResponse.json({ invoices })
  } catch (error) {
    console.error("Error fetching invoices:", error)
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 })
  }
}

// POST - Generate invoice for a payment
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { paymentId, items, billingDetails } = body

    if (!paymentId || !items || items.length === 0) {
      return NextResponse.json({ error: "Payment ID and items are required" }, { status: 400 })
    }

    // Verify payment belongs to user
    const payment = await sql`
      SELECT p.*, c.name as conference_name, c.organization_id
      FROM "Payment" p
      LEFT JOIN "Conference" c ON p.conference_id = c.id
      WHERE p.id = ${paymentId} AND p.user_id = ${session.id}
    `

    if (payment.length === 0) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 })
    }

    // Check if invoice already exists
    const existingInvoice = await sql`
      SELECT id FROM "Invoice" WHERE payment_id = ${paymentId}
    `

    if (existingInvoice.length > 0) {
      return NextResponse.json({ 
        error: "Invoice already exists", 
        invoiceId: existingInvoice[0].id 
      }, { status: 409 })
    }

    // Generate invoice number
    const year = new Date().getFullYear()
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "Invoice" 
      WHERE EXTRACT(YEAR FROM created_at) = ${year}
    `
    const invoiceCount = parseInt(countResult[0].count) + 1
    const invoiceNumber = `INV-${year}-${String(invoiceCount).padStart(6, "0")}`

    // Calculate totals
    const subtotal = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0)
    const taxRate = 0.18 // 18% GST
    const tax = subtotal * taxRate
    const total = subtotal + tax

    // Create invoice
    const invoice = await sql`
      INSERT INTO "Invoice" (
        id,
        payment_id,
        user_id,
        invoice_number,
        items,
        billing_name,
        billing_email,
        billing_address,
        billing_phone,
        subtotal,
        tax_rate,
        tax_amount,
        total,
        currency,
        status,
        created_at,
        updated_at
      ) VALUES (
        gen_random_uuid(),
        ${paymentId},
        ${session.id},
        ${invoiceNumber},
        ${JSON.stringify(items)},
        ${billingDetails?.name || session.name || ""},
        ${billingDetails?.email || session.email || ""},
        ${billingDetails?.address || ""},
        ${billingDetails?.phone || ""},
        ${subtotal},
        ${taxRate},
        ${tax},
        ${total},
        ${payment[0].currency || "INR"},
        'generated',
        NOW(),
        NOW()
      )
      RETURNING *
    `

    return NextResponse.json({ 
      success: true, 
      invoice: invoice[0],
      message: "Invoice generated successfully"
    })
  } catch (error) {
    console.error("Error generating invoice:", error)
    return NextResponse.json({ error: "Failed to generate invoice" }, { status: 500 })
  }
}
