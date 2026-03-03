import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateOrderId, type CartItem } from "@/lib/payment"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const body = await request.json()
    const { conferenceId, items, currency, paymentMethod, billingInfo } = body

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items in cart" }, { status: 400 })
    }

    if (conferenceId) {
      const conference = await prisma.conference.findUnique({
        where: { id: conferenceId },
        select: { organizationId: true },
      })

      if (!conference || conference.organizationId !== tenant.id) {
        return NextResponse.json({ error: "Conference not found" }, { status: 404 })
      }
    }

    const orderId = generateOrderId()
    const amount = (items as CartItem[]).reduce((sum: number, item: CartItem) => sum + item.price * item.quantity, 0)

    const payment = await prisma.payment.create({
      data: {
        organizationId: tenant.id,
        userId: session.id,
        conferenceId: conferenceId || null,
        orderId,
        amount,
        currency: currency || "USD",
        status: "PENDING",
        paymentMethod,
        items: items,
        gatewayResponse: { billingInfo },
      },
    })

    // For bank transfer, just return payment info
    if (paymentMethod === "bank_transfer") {
      return NextResponse.json({
        paymentId: payment.id,
        orderId: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        bankDetails: {
          bankName: "HDFC Bank",
          accountNumber: "50100123456789",
          ifscCode: "HDFC0001234",
          accountName: `${tenant.brandName} Conference Services`,
          reference: orderId,
        },
      })
    }

    // For CCAvenue, generate payment URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const paymentUrl = `${baseUrl}/api/payments/ccavenue/initiate?orderId=${orderId}`

    return NextResponse.json({
      paymentId: payment.id,
      orderId: payment.orderId,
      paymentUrl,
    })
  } catch (error) {
    console.error("Payment session error:", error)
    return NextResponse.json({ error: "Failed to create payment session" }, { status: 500 })
  }
}
