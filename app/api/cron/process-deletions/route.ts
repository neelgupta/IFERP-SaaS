import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (optional security)
    const authHeader = request.headers.get("authorization")
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Find approved requests past their scheduled deletion date
    const pendingDeletions = await sql`
      SELECT dr.*, o.name as "orgName"
      FROM deletion_requests dr
      JOIN "Organization" o ON dr."organizationId" = o.id
      WHERE dr.status = 'APPROVED'
        AND dr."scheduledDeletionAt" <= NOW()
    `

    const results = []

    for (const deletion of pendingDeletions) {
      try {
        // Delete organization data in order (respecting FK constraints)

        // 1. Delete sessions
        await sql`DELETE FROM "Session" WHERE "userId" IN (
          SELECT id FROM "User" WHERE "organizationId" = ${deletion.organizationId}
        )`

        // 2. Delete OTP codes
        await sql`DELETE FROM otp_codes WHERE user_id IN (
          SELECT id FROM "User" WHERE "organizationId" = ${deletion.organizationId}
        )`

        // 3. Delete newsletter data
        await sql`DELETE FROM newsletter_campaign_groups WHERE campaign_id IN (
          SELECT id FROM newsletter_campaigns WHERE organization_id = ${deletion.organizationId}
        )`
        await sql`DELETE FROM newsletter_campaigns WHERE organization_id = ${deletion.organizationId}`
        await sql`DELETE FROM newsletter_groups WHERE organization_id = ${deletion.organizationId}`

        // 4. Delete messaging data
        await sql`DELETE FROM "MessagingAuditLog" WHERE "organizationId" = ${deletion.organizationId}`
        await sql`DELETE FROM synced_contacts WHERE "organizationId" = ${deletion.organizationId}`
        await sql`DELETE FROM external_data_sources WHERE "organizationId" = ${deletion.organizationId}`

        // 5. Delete users
        await sql`DELETE FROM "User" WHERE "organizationId" = ${deletion.organizationId}`

        // 6. Delete organization
        await sql`DELETE FROM "Organization" WHERE id = ${deletion.organizationId}`

        // 7. Mark deletion as executed
        await sql`
          UPDATE deletion_requests 
          SET status = 'EXECUTED', "executedAt" = NOW(), "updatedAt" = NOW()
          WHERE id = ${deletion.id}
        `

        results.push({ id: deletion.id, orgName: deletion.orgName, status: "success" })
      } catch (err: any) {
        console.error(`Failed to delete org ${deletion.organizationId}:`, err)
        results.push({ id: deletion.id, orgName: deletion.orgName, status: "error", error: err.message })
      }
    }

    return NextResponse.json({
      processed: results.length,
      results,
    })
  } catch (error: any) {
    console.error("Error processing deletions:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
