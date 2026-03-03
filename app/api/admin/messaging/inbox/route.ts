import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSession } from "@/lib/auth"
import { checkRateLimit, getRateLimitKey, getClientIp, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit"

const mockInboxMessages = [
  {
    id: "1",
    paperId: "P2024-001",
    authorName: "Dr. Sarah Johnson",
    paperTitle: "Machine Learning in Healthcare Diagnostics",
    subject: "Clarification on Dataset Requirements",
    preview:
      "Could you please provide more details about the dataset specifications mentioned in the submission gui...",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    isRead: false,
    isStarred: true,
    isNew: true,
  },
  {
    id: "2",
    paperId: "P2024-015",
    authorName: "Prof. Michael Chen",
    paperTitle: "Quantum Computing Applications in Cryptography",
    subject: "Re: Submission Confirmation",
    preview: "Thank you for confirming receipt of my paper. I wanted to follow up regarding the review timeline...",
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    isRead: false,
    isStarred: false,
    isNew: true,
  },
  {
    id: "3",
    paperId: "P2024-008",
    authorName: "Dr. Emily Rodriguez",
    paperTitle: "Sustainable Energy Solutions for Urban Development",
    subject: "Question about Formatting Requirements",
    preview: "I noticed that the template shows different margins than what was specified in the call for papers...",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    isRead: true,
    isStarred: false,
    isNew: false,
  },
  {
    id: "4",
    paperId: "P2024-012",
    authorName: "Prof. Aisha Patel",
    paperTitle: "Blockchain Technology in Supply Chain Management",
    subject: "Copyright Transfer Form",
    preview: "I have completed the copyright transfer form but am having trouble uploading it to the system...",
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    isRead: true,
    isStarred: false,
    isNew: false,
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

    const { search = "", starred = "false" } = Object.fromEntries(request.nextUrl.searchParams)
    const isStarred = starred === "true"

    if (DEMO_MODE) {
      let messages = [...mockInboxMessages]

      if (isStarred) {
        messages = messages.filter((m) => m.isStarred)
      }

      if (search) {
        const searchLower = search.toLowerCase()
        messages = messages.filter(
          (m) =>
            m.authorName.toLowerCase().includes(searchLower) ||
            m.paperId.toLowerCase().includes(searchLower) ||
            m.subject.toLowerCase().includes(searchLower) ||
            m.paperTitle.toLowerCase().includes(searchLower),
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
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userResult = await sql`
      SELECT "hasMessagingAccess", role, "organizationId" FROM "User" WHERE id = ${session.id}
    `

    const user = userResult[0]
    if (!user?.hasMessagingAccess && !["ADMIN", "SALES_TEAM"].includes(user?.role)) {
      return NextResponse.json({ error: "Messaging access denied" }, { status: 403 })
    }

    const { page = "1", limit = "20" } = Object.fromEntries(request.nextUrl.searchParams)
    const pageNum = Number.parseInt(page as string)
    const limitNum = Number.parseInt(limit as string)
    const offset = (pageNum - 1) * limitNum

    const orgId = session.organizationId || user.organizationId
    const isSalesTeam = user.role === "SALES_TEAM"
    const userId = session.id

    let threads
    let totalResult

    // For SALES_TEAM users, only show threads they created or are assigned to
    // For ADMIN users, show all threads in the organization
    if (isStarred && search) {
      if (isSalesTeam) {
        threads = await sql`
          SELECT t.*, 
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND t."isStarred" = true
            AND (t."createdBy" = ${userId} OR t."assignedToUserId" = ${userId})
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperTitle" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR t.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId}
            AND status != 'ARCHIVED'
            AND "isStarred" = true
            AND ("createdBy" = ${userId} OR "assignedToUserId" = ${userId})
            AND (
              "authorName" ILIKE ${"%" + search + "%"}
              OR "paperTitle" ILIKE ${"%" + search + "%"}
              OR "paperId" ILIKE ${"%" + search + "%"}
              OR subject ILIKE ${"%" + search + "%"}
            )
        `
      } else {
        threads = await sql`
          SELECT t.*, 
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND t."isStarred" = true
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperTitle" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR t.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId}
            AND status != 'ARCHIVED'
            AND "isStarred" = true
            AND (
              "authorName" ILIKE ${"%" + search + "%"}
              OR "paperTitle" ILIKE ${"%" + search + "%"}
              OR "paperId" ILIKE ${"%" + search + "%"}
              OR subject ILIKE ${"%" + search + "%"}
            )
        `
      }
    } else if (isStarred) {
      if (isSalesTeam) {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND t."isStarred" = true
            AND (t."createdBy" = ${userId} OR t."assignedToUserId" = ${userId})
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId} AND status != 'ARCHIVED' AND "isStarred" = true
            AND ("createdBy" = ${userId} OR "assignedToUserId" = ${userId})
        `
      } else {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND t."isStarred" = true
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId} AND status != 'ARCHIVED' AND "isStarred" = true
        `
      }
    } else if (search) {
      if (isSalesTeam) {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND (t."createdBy" = ${userId} OR t."assignedToUserId" = ${userId})
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperTitle" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR t.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId}
            AND status != 'ARCHIVED'
            AND ("createdBy" = ${userId} OR "assignedToUserId" = ${userId})
            AND (
              "authorName" ILIKE ${"%" + search + "%"}
              OR "paperTitle" ILIKE ${"%" + search + "%"}
              OR "paperId" ILIKE ${"%" + search + "%"}
              OR subject ILIKE ${"%" + search + "%"}
            )
        `
      } else {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND (
              t."authorName" ILIKE ${"%" + search + "%"}
              OR t."paperTitle" ILIKE ${"%" + search + "%"}
              OR t."paperId" ILIKE ${"%" + search + "%"}
              OR t.subject ILIKE ${"%" + search + "%"}
            )
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId}
            AND status != 'ARCHIVED'
            AND (
              "authorName" ILIKE ${"%" + search + "%"}
              OR "paperTitle" ILIKE ${"%" + search + "%"}
              OR "paperId" ILIKE ${"%" + search + "%"}
              OR subject ILIKE ${"%" + search + "%"}
            )
        `
      }
    } else {
      if (isSalesTeam) {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
            AND (t."createdBy" = ${userId} OR t."assignedToUserId" = ${userId})
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId} AND status != 'ARCHIVED'
            AND ("createdBy" = ${userId} OR "assignedToUserId" = ${userId})
        `
      } else {
        threads = await sql`
          SELECT t.*,
            (SELECT content FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastMessageContent",
            (SELECT "senderType" FROM "MessagingMessage" WHERE "threadId" = t.id ORDER BY "createdAt" DESC LIMIT 1) as "lastSenderType",
            (SELECT COUNT(*) FROM "MessagingMessage" WHERE "threadId" = t.id AND "senderType" = 'CUSTOMER') as "customerMsgCount"
          FROM "MessagingThread" t
          WHERE t."organizationId" = ${orgId}
            AND t.status != 'ARCHIVED'
          ORDER BY t."lastMessageAt" DESC
          LIMIT ${limitNum} OFFSET ${offset}
        `
        totalResult = await sql`
          SELECT COUNT(*) as count FROM "MessagingThread"
          WHERE "organizationId" = ${orgId} AND status != 'ARCHIVED'
        `
      }
    }

    const total = Number(totalResult[0]?.count || 0)

    const messages = threads.map((t: any) => ({
      id: t.id,
      paperId: t.paperId,
      authorName: t.authorName,
      authorEmail: t.authorEmail,
      paperTitle: t.paperTitle,
      subject: t.subject,
      preview: t.lastMessageContent?.substring(0, 100) || "",
      timestamp: t.lastMessageAt || t.createdAt,
      isRead: t.unreadCount === 0,
      isStarred: t.isStarred || false,
      isNew: t.unreadCount > 0,
      hasCustomerReply: Number(t.customerMsgCount) > 0,
      lastSenderType: t.lastSenderType,
    }))

    return NextResponse.json({
      messages,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    })
  } catch (error) {
    console.error("[v0] Error fetching inbox:", error)
    return NextResponse.json({ error: "Failed to fetch inbox" }, { status: 500 })
  }
}
