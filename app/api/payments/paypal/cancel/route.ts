import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

// PayPal redirects here when user cancels payment
export async function GET(request: NextRequest) {
  const sql = neon(process.env.DATABASE_URL!)
  const { searchParams } = new URL(request.url)
  const token = searchParams.get("token")
  const origin = request.nextUrl.origin

  if (token) {
    // Update registration status to cancelled (paypalOrderId is stored in metadata)
    await sql`
      UPDATE "Registration"
      SET status = 'CANCELLED',
          "updatedAt" = NOW()
      WHERE metadata->>'paypalOrderId' = ${token}
    `
  }

  // Find the conference slug to redirect back to registration
  let redirectUrl = `${origin}`
  if (token) {
    const rows = await sql`
      SELECT c.slug
      FROM "Registration" r
      JOIN "Conference" c ON c.id = r."conferenceId"
      WHERE r.metadata->>'paypalOrderId' = ${token}
      LIMIT 1
    `
    if (rows[0]?.slug) {
      redirectUrl = `${origin}/submit/${rows[0].slug}?type=registration&payment=cancelled`
    }
  }

  return NextResponse.redirect(redirectUrl)
}
