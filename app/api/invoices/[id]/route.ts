import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// GET - Fetch single invoice
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const invoice = await sql`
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
      WHERE i.id = ${id} AND i.user_id = ${session.id}
    `

    if (invoice.length === 0) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    return NextResponse.json({ invoice: invoice[0] })
  } catch (error) {
    console.error("Error fetching invoice:", error)
    return NextResponse.json({ error: "Failed to fetch invoice" }, { status: 500 })
  }
}
