import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { checkRateLimit, getRateLimitKey, getClientIp, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit"

const mockSentMessages = [
  {
    id: "1",
    paperId: "P2024-001",
    recipientName: "Dr. Sarah Johnson",
    paperTitle: "Machine Learning in Healthcare Diagnostics",
    subject: "Re: Dataset Requirements Information",
    preview: "Thank you for your inquiry. The dataset should include at least 10,000 samples with proper labeling...",
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    deliveryStatus: "SENT",
  },
  {
    id: "2",
    paperId: "P2024-015",
    recipientName: "Prof. Michael Chen",
    paperTitle: "Quantum Computing Applications in Cryptography",
    subject: "Review Timeline Update",
    preview: "The review process typically takes 4-6 weeks. You will receive notifications at each stage...",
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    deliveryStatus: "SENT",
  },
  {
    id: "3",
    paperId: "P2024-008",
    recipientName: "Dr. Emily Rodriguez",
    paperTitle: "Sustainable Energy Solutions for Urban Development",
    subject: "Re: Formatting Requirements",
    preview:
      "Please use the margins specified in the latest template (1 inch on all sides). The earlier version had an error...",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    deliveryStatus: "PENDING",
  },
]

export async function GET(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers)
    const rateLimitKey = getRateLimitKey("messagingFetch", clientIp)
    const rateLimitResult = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIGS.messagingFetch)

    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later.", retryAfter: rateLimitResult.retryAfter },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitResult.retryAfter),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateLimitResult.resetTime),
          },
        },
      )
    }

    const { search = "" } = Object.fromEntries(request.nextUrl.searchParams)

    if (DEMO_MODE) {
      let messages = [...mockSentMessages]

      if (search) {
        const searchLower = search.toLowerCase()
        messages = messages.filter(
          (m) =>
            m.recipientName.toLowerCase().includes(searchLower) ||
            m.paperId.toLowerCase().includes(searchLower) ||
            m.subject.toLowerCase().includes(searchLower),
        )
      }

      return NextResponse.json({
        messages,
        total: messages.length,
        page: 1,
        totalPages: 1,
      })
    }

    const session = await getSession()
    console.log("[v0] Sent API - Session:", session ? `user=${session.email}, role=${session.role}` : "null")

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check messaging access
    const userResult = await sql`
      SELECT "hasMessagingAccess", role, "organizationId" FROM "User" WHERE id = ${session.id}
    `

    const user = userResult[0]
    console.log("[v0] Sent API - User from DB:", user)

    if (!user?.hasMessagingAccess && user?.role !== "ADMIN" && user?.role !== "SALES_TEAM") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { page = "1", limit = "20" } = Object.fromEntries(request.nextUrl.searchParams)
    const pageNum = Number.parseInt(page as string)
    const limitNum = Number.parseInt(limit as string)
    const offset = (pageNum - 1) * limitNum

    const orgId = session.organizationId
    const isSalesTeam = user.role === "SALES_TEAM"
    const userId = session.id

    // Get sent messages (outbound messages = messages sent by STAFF)
    // For SALES_TEAM, only show messages they sent
    // For ADMIN, show all messages in the organization
    let messages
    let totalResult

    if (search) {
      if (isSalesTeam) {
        messages = await sql`
          SELECT m.*, t."paperId", t."paperTitle", t."authorName" as "recipientName", m.subject
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND m."senderId" = ${userId}
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR m.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY m."createdAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND m."senderId" = ${userId}
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR m.subject ILIKE ${"%" + search + "%"}
            )
        `
      } else {
        messages = await sql`
          SELECT m.*, t."paperId", t."paperTitle", t."authorName" as "recipientName", m.subject
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR m.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY m."createdAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR m.subject ILIKE ${"%" + search + "%"}
            )
        `
      }
    } else {
      if (isSalesTeam) {
        messages = await sql`
          SELECT m.*, t."paperId", t."paperTitle", t."authorName" as "recipientName", m.subject
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND m."senderId" = ${userId}
          ORDER BY m."createdAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
            AND m."senderId" = ${userId}
        `
      } else {
        messages = await sql`
          SELECT m.*, t."paperId", t."paperTitle", t."authorName" as "recipientName", m.subject
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
          ORDER BY m."createdAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count
          FROM "MessagingMessage" m
          JOIN "MessagingThread" t ON m."threadId" = t.id
          WHERE t."organizationId" = ${orgId}
            AND m."senderType" = 'STAFF'
        `
      }
    }

    const total = Number(totalResult[0]?.count || 0)
    console.log("[v0] Sent API - Found messages:", messages.length, "Total:", total)

    // Transform to expected format
    const formattedMessages = messages.map((m: any) => ({
      id: m.id,
      threadId: m.threadId, // Add threadId for proper navigation
      paperId: m.paperId,
      recipientName: m.recipientName,
      paperTitle: m.paperTitle,
      subject: m.subject,
      preview: m.content?.substring(0, 100) || "",
      timestamp: m.createdAt,
      deliveryStatus: m.deliveryStatus || "SENT", // Use deliveryStatus instead of isRead
    }))

    return NextResponse.json({
      messages: formattedMessages,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    })
  } catch (error) {
    console.error("[v0] Error fetching sent messages:", error)
    return NextResponse.json({ error: "Failed to fetch sent messages" }, { status: 500 })
  }
}
