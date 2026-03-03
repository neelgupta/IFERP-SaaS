import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
    } catch (error) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = sessionData.organizationId

    if (!organizationId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Check if user has admin role
    const userRole = sessionData.session?.role
    if (!["SUPER_ADMIN", "ORG_ADMIN", "ADMIN", "SALES_TEAM"].includes(userRole || "")) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get("period") || "7d"

    // Calculate date range for current period
    const now = new Date()
    const startDate = new Date()
    let periodDays = 7

    switch (period) {
      case "24h":
        startDate.setHours(startDate.getHours() - 24)
        periodDays = 1
        break
      case "7d":
        startDate.setDate(startDate.getDate() - 7)
        periodDays = 7
        break
      case "30d":
        startDate.setDate(startDate.getDate() - 30)
        periodDays = 30
        break
      case "90d":
        startDate.setDate(startDate.getDate() - 90)
        periodDays = 90
        break
    }

    const startDateStr = startDate.toISOString()

    const prevStartDate = new Date(startDate)
    prevStartDate.setDate(prevStartDate.getDate() - periodDays)
    const prevEndDate = new Date(startDate)
    const prevStartDateStr = prevStartDate.toISOString()
    const prevEndDateStr = prevEndDate.toISOString()

    // Get messages sent count (STAFF messages) - current period
    const sentResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingMessage"
      WHERE "senderType" = 'STAFF'
      AND "createdAt" >= ${startDateStr}::timestamp
    `
    const messagesSent = Number(sentResult[0]?.count || 0)

    // Get messages sent - previous period for comparison
    const prevSentResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingMessage"
      WHERE "senderType" = 'STAFF'
      AND "createdAt" >= ${prevStartDateStr}::timestamp
      AND "createdAt" < ${prevEndDateStr}::timestamp
    `
    const prevMessagesSent = Number(prevSentResult[0]?.count || 0)

    // Get messages received count (CUSTOMER messages)
    const receivedResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingMessage"
      WHERE "senderType" = 'CUSTOMER'
      AND "createdAt" >= ${startDateStr}::timestamp
    `
    const messagesReceived = Number(receivedResult[0]?.count || 0)

    // Get active threads count
    const threadsResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingThread"
      WHERE "organizationId" = ${organizationId}
      AND status = 'OPEN'
    `
    const activeThreads = Number(threadsResult[0]?.count || 0)

    const responseTimeResult = await sql`
      SELECT AVG(EXTRACT(EPOCH FROM (staff_msg."createdAt" - customer_msg."createdAt")) / 3600) as avg_hours
      FROM "MessagingMessage" customer_msg
      INNER JOIN LATERAL (
        SELECT "createdAt" FROM "MessagingMessage" 
        WHERE "threadId" = customer_msg."threadId" 
        AND "senderType" = 'STAFF'
        AND "createdAt" > customer_msg."createdAt"
        ORDER BY "createdAt" ASC
        LIMIT 1
      ) staff_msg ON true
      WHERE customer_msg."senderType" = 'CUSTOMER'
      AND customer_msg."createdAt" >= ${startDateStr}::timestamp
    `
    const avgResponseTime = Number(responseTimeResult[0]?.avg_hours || 0)

    const violationsResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${organizationId}
      AND "actionCategory" = 'VIOLATION'
      AND "createdAt" >= ${startDateStr}::timestamp
    `
    const violations = Number(violationsResult[0]?.count || 0)

    // Get violations from previous period for trend
    const prevViolationsResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${organizationId}
      AND "actionCategory" = 'VIOLATION'
      AND "createdAt" >= ${prevStartDateStr}::timestamp
      AND "createdAt" < ${prevEndDateStr}::timestamp
    `
    const prevViolations = Number(prevViolationsResult[0]?.count || 0)
    const violationTrend = violations - prevViolations

    // Get violations by type from metadata
    const violationsByType = await sql`
      SELECT metadata FROM "MessagingAuditLog"
      WHERE "organizationId" = ${organizationId}
      AND "actionCategory" = 'VIOLATION'
      AND "createdAt" >= ${startDateStr}::timestamp
    `

    const violationCounts = {
      email: 0,
      phone: 0,
      socialMedia: 0,
      whatsapp: 0,
      skype: 0,
    }

    violationsByType.forEach((v: any) => {
      const type = (v.metadata?.violationType || "").toLowerCase()
      if (type.includes("email")) violationCounts.email++
      else if (type.includes("phone")) violationCounts.phone++
      else if (type.includes("social")) violationCounts.socialMedia++
      else if (type.includes("whatsapp")) violationCounts.whatsapp++
      else if (type.includes("skype")) violationCounts.skype++
    })

    const salesTeam = await sql`
      SELECT 
        u.id, 
        u.name,
        COALESCE(stm."totalMessagesSent", 0) as "messagesSent",
        COALESCE(stm."totalViolations", 0) as violations
      FROM "User" u
      LEFT JOIN "SalesTeamMember" stm ON stm."userId" = u.id
      WHERE u."organizationId" = ${organizationId}
      AND u.role IN ('SALES_EXECUTIVE', 'SALES_TEAM')
      ORDER BY COALESCE(stm."totalMessagesSent", 0) DESC
      LIMIT 10
    `

    const topSalesReps = salesTeam.map((rep: any) => ({
      name: rep.name || "Unknown",
      messagesSent: Number(rep.messagesSent || 0),
      responseTime: 0, // Would need more complex calculation
      violations: Number(rep.violations || 0),
    }))

    // Get messages by day for chart
    const messagesByDay: Array<{ day: string; sent: number; received: number }> = []
    const responseTimeByDay: Array<{ day: string; time: number }> = []
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    const daysToShow = period === "24h" ? 1 : 7

    for (let i = daysToShow - 1; i >= 0; i--) {
      const dayStart = new Date()
      dayStart.setDate(dayStart.getDate() - i)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(dayStart)
      dayEnd.setHours(23, 59, 59, 999)

      const daySent = await sql`
        SELECT COUNT(*) as count FROM "MessagingMessage"
        WHERE "senderType" = 'STAFF'
        AND "createdAt" >= ${dayStart.toISOString()}::timestamp
        AND "createdAt" <= ${dayEnd.toISOString()}::timestamp
      `

      const dayReceived = await sql`
        SELECT COUNT(*) as count FROM "MessagingMessage"
        WHERE "senderType" = 'CUSTOMER'
        AND "createdAt" >= ${dayStart.toISOString()}::timestamp
        AND "createdAt" <= ${dayEnd.toISOString()}::timestamp
      `

      messagesByDay.push({
        day: days[dayStart.getDay()],
        sent: Number(daySent[0]?.count || 0),
        received: Number(dayReceived[0]?.count || 0),
      })

      const dayResponseTime = await sql`
        SELECT AVG(EXTRACT(EPOCH FROM (staff_msg."createdAt" - customer_msg."createdAt")) / 3600) as avg_hours
        FROM "MessagingMessage" customer_msg
        INNER JOIN LATERAL (
          SELECT "createdAt" FROM "MessagingMessage" 
          WHERE "threadId" = customer_msg."threadId" 
          AND "senderType" = 'STAFF'
          AND "createdAt" > customer_msg."createdAt"
          ORDER BY "createdAt" ASC
          LIMIT 1
        ) staff_msg ON true
        WHERE customer_msg."senderType" = 'CUSTOMER'
        AND customer_msg."createdAt" >= ${dayStart.toISOString()}::timestamp
        AND customer_msg."createdAt" <= ${dayEnd.toISOString()}::timestamp
      `

      responseTimeByDay.push({
        day: days[dayStart.getDay()],
        time: Number(dayResponseTime[0]?.avg_hours || 0),
      })
    }

    const changeMessagesSent =
      prevMessagesSent > 0
        ? Math.round(((messagesSent - prevMessagesSent) / prevMessagesSent) * 100)
        : messagesSent > 0
          ? 100
          : 0

    return NextResponse.json({
      overview: {
        totalMessagesSent: messagesSent,
        totalMessagesReceived: messagesReceived,
        activeThreads: activeThreads,
        avgResponseTime: Math.round(avgResponseTime * 10) / 10,
        changeMessagesSent,
        changeMessagesReceived: 0,
        changeActiveThreads: 0,
        changeResponseTime: 0,
      },
      violations: {
        total: violations,
        byType: violationCounts,
        trend: violationTrend,
      },
      topSalesReps,
      messagesByDay,
      responseTimeByDay,
    })
  } catch (error) {
    console.error("Analytics error:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
