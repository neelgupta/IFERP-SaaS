export interface CartItem {
  id: string
  type: "registration" | "publication" | "certificate" | "extra_pages" | "conference_pass"
  name: string
  description?: string
  price: number
  quantity: number
  metadata?: Record<string, unknown>
}

export interface PaymentSession {
  orderId: string
  userId: string
  conferenceId?: string
  organizationId?: string // Added organizationId parameter
  items: CartItem[]
  amount: number
  currency: string
  status: "pending" | "processing" | "completed" | "failed"
  createdAt: Date
}

export function generateId(length = 8): string {
  const chars = "abcdef0123456789"
  let result = ""
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)]
  }
  return result
}

export function calculateTotal(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.price * item.quantity, 0)
}

export function generateOrderId(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = generateId(6).toUpperCase()
  return `ORD-${timestamp}-${random}`
}

export function generateTicketNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = generateId(4).toUpperCase()
  return `TKT-${timestamp}-${random}`
}

export function generateVerificationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) code += "-"
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

// CCAvenue Integration helpers
export interface CCavenueConfig {
  merchantId: string
  accessCode: string
  workingKey: string
  redirectUrl: string
  cancelUrl: string
}

export function getCCavenueConfig(): CCavenueConfig {
  return {
    merchantId: process.env.CCAVENUE_MERCHANT_ID || "",
    accessCode: process.env.CCAVENUE_ACCESS_CODE || "",
    workingKey: process.env.CCAVENUE_WORKING_KEY || "",
    redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/ccavenue/callback`,
    cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/ccavenue/cancel`,
  }
}

export async function createPaymentSession(
  userId: string,
  items: CartItem[],
  currency = "USD",
  conferenceId?: string,
  organizationId?: string, // Added organizationId parameter
): Promise<PaymentSession> {
  const orderId = generateOrderId()
  const amount = calculateTotal(items)

  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./db")
    await prisma.payment.create({
      data: {
        userId,
        conferenceId,
        organizationId, // Include organizationId in payment
        orderId,
        amount,
        currency,
        status: "PENDING",
        items: items as unknown as Parameters<typeof JSON.stringify>[0],
      },
    })
  }

  return {
    orderId,
    userId,
    conferenceId,
    organizationId, // Include organizationId in PaymentSession
    items,
    amount,
    currency,
    status: "pending",
    createdAt: new Date(),
  }
}

export async function completePayment(
  orderId: string,
  transactionId: string,
  paymentMethod: string,
  gatewayResponse?: Record<string, unknown>,
) {
  if (!process.env.DATABASE_URL) {
    return { orderId, status: "COMPLETED" }
  }

  const { prisma } = await import("./db")
  const payment = await prisma.payment.update({
    where: { orderId },
    data: {
      status: "COMPLETED",
      transactionId,
      paymentMethod,
      gatewayResponse: gatewayResponse as Parameters<typeof JSON.stringify>[0],
      paidAt: new Date(),
    },
    include: {
      user: true,
      conference: true,
    },
  })

  const items = payment.items as unknown as CartItem[]

  for (const item of items) {
    if (item.type === "conference_pass" && payment.conferenceId) {
      await prisma.conferenceTicket.create({
        data: {
          organizationId: payment.organizationId,
          conferenceId: payment.conferenceId,
          userId: payment.userId,
          ticketNumber: generateTicketNumber(),
          ticketType: (item.metadata?.ticketType as string) || "regular",
          qrCode: generateVerificationCode(),
        },
      })
    }

    if (item.type === "certificate") {
      await prisma.certificate.create({
        data: {
          organizationId: payment.organizationId,
          userId: payment.userId,
          type: "PARTICIPATION",
          title: item.name,
          recipientName: `${payment.user.firstName} ${payment.user.lastName}`,
          conferenceName: payment.conference?.name,
          verificationCode: generateVerificationCode(),
        },
      })
    }
  }

  await prisma.notification.create({
    data: {
      organizationId: payment.organizationId,
      userId: payment.userId,
      type: "PAYMENT",
      title: "Payment Successful",
      message: `Your payment of ${payment.currency} ${payment.amount.toFixed(2)} has been processed successfully. Order ID: ${orderId}`,
      link: `/payments/${payment.id}`,
    },
  })

  return payment
}

export async function generateSubmissionCertificate(
  submissionId: string,
  type: "PARTICIPATION" | "PRESENTATION" | "BEST_PAPER",
) {
  if (!process.env.DATABASE_URL) {
    return { id: "demo-cert", type, verificationCode: generateVerificationCode() }
  }

  const { prisma } = await import("./db")
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      author: true,
      conference: true,
    },
  })

  if (!submission) throw new Error("Submission not found")

  const certificate = await prisma.certificate.create({
    data: {
      organizationId: submission.organizationId,
      userId: submission.authorId,
      type,
      title:
        type === "BEST_PAPER"
          ? "Best Paper Award"
          : type === "PRESENTATION"
            ? "Certificate of Presentation"
            : "Certificate of Participation",
      recipientName: `${submission.author.firstName} ${submission.author.lastName}`,
      conferenceName: submission.conference.name,
      paperTitle: submission.title,
      verificationCode: generateVerificationCode(),
    },
  })

  await prisma.notification.create({
    data: {
      organizationId: submission.organizationId,
      userId: submission.authorId,
      type: "CERTIFICATE",
      title: "Certificate Generated",
      message: `Your ${certificate.title} for "${submission.title}" is ready for download.`,
      link: `/certificates/${certificate.id}`,
    },
  })

  return certificate
}

export const servicePricing = {
  registration: {
    regular: { USD: 350, INR: 25000 },
    student: { USD: 200, INR: 15000 },
    virtual: { USD: 150, INR: 10000 },
  },
  publication: {
    standard: { USD: 100, INR: 7500 },
    express: { USD: 200, INR: 15000 },
  },
  extraPages: {
    perPage: { USD: 25, INR: 1800 },
  },
  certificate: {
    digital: { USD: 0, INR: 0 },
    printed: { USD: 25, INR: 1800 },
  },
}
