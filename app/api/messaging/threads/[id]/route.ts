import { type NextRequest, NextResponse } from "next/server"
import { sql, DEMO_MODE } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

interface RouteContext {
  params: Promise<{ id: string }>
}

// GET - Fetch a single thread
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params

    if (DEMO_MODE) {
      return NextResponse.json({
        thread: {
          id,
          paperId: "P2024-001",
          paperTitle: "Demo Paper",
          authorName: "Demo Author",
          authorEmail: "demo@example.com",
          subject: "Demo Subject",
          status: "OPEN",
          lastMessageAt: new Date().toISOString(),
          messageCount: 1,
          messages: [
            {
              id: "msg-1",
              direction: "INBOUND",
              senderName: "Demo Author",
              subject: "Demo Subject",
              bodyText: "This is a demo message",
              createdAt: new Date().toISOString(),
            },
          ],
        },
      })
    }

    const { session, tenant } = await getSessionAndTenant(request)
    if (!session || !tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const threadResult = await sql`
      SELECT * FROM "MessagingThread"
      WHERE id = ${id} AND "organizationId" = ${tenant.id}
    `

    if (!threadResult || threadResult.length === 0) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 })
    }

    const thread = threadResult[0]

    // Get messages with attachments
    const messages = await sql`
      SELECT m.*, 
        (SELECT json_agg(a) FROM "MessagingAttachment" a WHERE a."messageId" = m.id) as attachments
      FROM "MessagingMessage" m
      WHERE m."threadId" = ${id}
      ORDER BY m."createdAt" ASC
    `

    return NextResponse.json({
      thread: {
        ...thread,
        messages: messages.map((m: any) => ({
          ...m,
          attachments: m.attachments || [],
        })),
      },
    })
  } catch (error) {
    console.error("[API] Error fetching thread:", error)
    return NextResponse.json({ error: "Failed to fetch thread" }, { status: 500 })
  }
}

// PATCH - Update thread (star, close, assign, etc.)
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const body = await request.json()

    if (DEMO_MODE) {
      return NextResponse.json({ thread: { id, ...body } })
    }

    const { session, tenant } = await getSessionAndTenant(request)
    if (!session || !tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const allowedFields = ["status", "isStarred", "isRead", "assignedToUserId", "assignedToName", "priority"]

    const updates: string[] = []
    const values: any[] = []
    let paramIndex = 1

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`"${field}" = $${paramIndex}`)
        values.push(body[field])
        paramIndex++
      }
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 })
    }

    // Add updatedAt
    updates.push(`"updatedAt" = NOW()`)

    values.push(id)
    values.push(tenant.id)

    const result = await sql.query(
      `UPDATE "MessagingThread" SET ${updates.join(", ")} 
       WHERE id = $${paramIndex} AND "organizationId" = $${paramIndex + 1}
       RETURNING *`,
      values,
    )

    return NextResponse.json({ thread: result.rows[0] })
  } catch (error) {
    console.error("[API] Error updating thread:", error)
    return NextResponse.json({ error: "Failed to update thread" }, { status: 500 })
  }
}

// DELETE - Archive/delete thread
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params

    if (DEMO_MODE) {
      return NextResponse.json({ thread: { id, status: "ARCHIVED" } })
    }

    const { session, tenant } = await getSessionAndTenant(request)
    if (!session || !tenant) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const result = await sql`
      UPDATE "MessagingThread" 
      SET status = 'ARCHIVED', "updatedAt" = NOW()
      WHERE id = ${id} AND "organizationId" = ${tenant.id}
      RETURNING *
    `

    return NextResponse.json({ thread: result[0] })
  } catch (error) {
    console.error("[API] Error archiving thread:", error)
    return NextResponse.json({ error: "Failed to archive thread" }, { status: 500 })
  }
}
