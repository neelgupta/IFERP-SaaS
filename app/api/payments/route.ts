import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function GET() {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const payments = await sql`
      SELECT
        p.id,
        p."invoiceNumber" AS "orderId",
        p.amount,
        p.currency,
        p.status,
        p."createdAt",
        p.description,
        p."paymentType",
        p.gateway,
        p."gatewayTransactionId",
        p."paidAt",
        c.name AS "conferenceName",
        c.slug AS "conferenceShortName"
      FROM "Payment" p
      LEFT JOIN "Conference" c ON p."conferenceId" = c.id
      WHERE p."userId" = ${session.user.id}
      ORDER BY p."createdAt" DESC
    `

    const formatted = payments.map((p: Record<string, unknown>) => ({
      id: p.id,
      orderId: p.orderId || p.id,
      amount: Number(p.amount) || 0,
      currency: (p.currency as string) || "INR",
      status: (p.status as string) || "PENDING",
      createdAt: p.createdAt,
      description: p.description || "Registration Fee",
      paymentType: p.paymentType,
      gateway: p.gateway,
      gatewayTransactionId: p.gatewayTransactionId,
      paidAt: p.paidAt,
      conference: {
        name: p.conferenceName || "Conference",
        shortName: p.conferenceShortName || "",
      },
    }))

    return NextResponse.json({ payments: formatted })
  } catch (error) {
    console.error("Failed to fetch payments:", error)
    return NextResponse.json({ error: "Failed to fetch payments" }, { status: 500 })
  }
}
