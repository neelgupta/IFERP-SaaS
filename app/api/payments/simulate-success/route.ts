import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateTicketNumber, generateVerificationCode } from "@/lib/payment"
import type { CartItem } from "@/lib/payment"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { orderId } = await request.json()

    const payment = await prisma.payment.findUnique({
      where: { orderId },
      include: {
        user: true,
        conference: true,
      },
    })

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 })
    }

    if (payment.organizationId !== session.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const transactionId = `TXN${Date.now()}`

    // Update payment status
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "COMPLETED",
        transactionId,
        paidAt: new Date(),
      },
    })

    // Process purchased items
    const items = payment.items as unknown as CartItem[]

    for (const item of items) {
      if (item.type === "conference_pass" && payment.conferenceId) {
        await prisma.conferenceTicket.create({
          data: {
            conferenceId: payment.conferenceId,
            userId: payment.userId,
            organizationId: payment.organizationId,
            ticketNumber: generateTicketNumber(),
            ticketType: (item.metadata?.ticketType as string) || "regular",
            qrCode: generateVerificationCode(),
          },
        })
      }
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: payment.userId,
        organizationId: payment.organizationId, // Add organizationId
        type: "PAYMENT",
        title: "Payment Successful",
        message: `Your payment of ${payment.currency} ${payment.amount.toFixed(2)} has been processed. Order ID: ${orderId}`,
        link: `/payments/success?orderId=${orderId}`,
      },
    })

    return NextResponse.json({ success: true, transactionId })
  } catch (error) {
    console.error("Simulate payment error:", error)
    return NextResponse.json({ error: "Payment simulation failed" }, { status: 500 })
  }
}
