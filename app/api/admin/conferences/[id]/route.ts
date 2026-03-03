import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const conferences = await sql`
      SELECT 
        c.*,
        (SELECT COUNT(*)::int FROM "Submission" s WHERE s."conferenceId" = c."id") as "submissionCount",
        (SELECT COUNT(*)::int FROM "Session" s WHERE s."conferenceId" = c."id") as "sessionCount",
        (SELECT COUNT(*)::int FROM "Registration" r WHERE r."conferenceId" = c."id") as "registrationCount",
        (SELECT COUNT(*)::int FROM "Submission" s WHERE s."conferenceId" = c."id" AND s."status" = 'ACCEPTED') as "acceptedCount"
      FROM "Conference" c
      WHERE c."id" = ${id} AND c."organizationId" = ${tenant.id}
    `

    if (conferences.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    return NextResponse.json({ conference: conferences[0] })
  } catch (error) {
    console.error("Fetch conference error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const data = await request.json()

    // Verify conference exists and belongs to this org
    const existing = await sql`
      SELECT "id" FROM "Conference" WHERE "id" = ${id} AND "organizationId" = ${tenant.id}
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    // Auto-set isPublished = true when status moves to an active state
    const activeStatuses = ['SUBMISSIONS_OPEN', 'REGISTRATION_OPEN', 'UNDER_REVIEW', 'IN_PROGRESS', 'ONGOING']
    if (data.status && activeStatuses.includes(data.status) && data.isPublished === undefined) {
      data.isPublished = true
    }

    // Parse tracks if provided as comma-separated string to {id, name} objects
    const tracks = data.tracks
      ? (typeof data.tracks === "string"
          ? data.tracks.split(",").map((t: string) => t.trim()).filter(Boolean).map((name: string) => ({
              id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
              name,
            }))
          : Array.isArray(data.tracks)
            ? data.tracks.map((t: unknown) =>
                typeof t === "string"
                  ? { id: t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), name: t }
                  : t
              )
            : data.tracks)
      : undefined

    // Build metadata with studentFee if provided
    let metadata = data.metadata
    if (data.studentFee !== undefined) {
      const existingMeta = await sql`SELECT "metadata" FROM "Conference" WHERE "id" = ${id}`
      const currentMeta = existingMeta[0]?.metadata || {}
      metadata = JSON.stringify({ ...currentMeta, studentFee: Number(data.studentFee) || 0 })
    }

    const result = await sql`
      UPDATE "Conference" SET
        "name" = COALESCE(${data.name ?? null}, "name"),
        "conferenceCode" = COALESCE(${data.conferenceCode ?? null}, "conferenceCode"),
        "shortDescription" = COALESCE(${data.shortDescription ?? null}, "shortDescription"),
        "description" = COALESCE(${data.description ?? null}, "description"),
        "venue" = COALESCE(${data.venue ?? null}, "venue"),
        "address" = COALESCE(${data.address ?? null}, "address"),
        "city" = COALESCE(${data.city ?? null}, "city"),
        "country" = COALESCE(${data.country ?? null}, "country"),
        "startDate" = COALESCE(${data.startDate ? new Date(data.startDate) : null}, "startDate"),
        "endDate" = COALESCE(${data.endDate ? new Date(data.endDate) : null}, "endDate"),
        "submissionDeadline" = COALESCE(${data.submissionDeadline ? new Date(data.submissionDeadline) : null}, "submissionDeadline"),
        "reviewDeadline" = COALESCE(${data.reviewDeadline ? new Date(data.reviewDeadline) : null}, "reviewDeadline"),
        "registrationDeadline" = COALESCE(${data.registrationDeadline ? new Date(data.registrationDeadline) : null}, "registrationDeadline"),
        "earlyBirdDeadline" = COALESCE(${data.earlyBirdDeadline ? new Date(data.earlyBirdDeadline) : null}, "earlyBirdDeadline"),
        "earlyBirdFee" = COALESCE(${data.earlyBirdFee !== undefined ? Number(data.earlyBirdFee) : null}, "earlyBirdFee"),
        "registrationFee" = COALESCE(${data.registrationFee !== undefined ? Number(data.registrationFee) : null}, "registrationFee"),
        "websiteUrl" = COALESCE(${data.websiteUrl ?? null}, "websiteUrl"),
        "contactEmail" = COALESCE(${data.contactEmail ?? null}, "contactEmail"),
        "status" = COALESCE(${data.status ?? null}, "status"),
        "isPublished" = COALESCE(${data.isPublished ?? null}, "isPublished"),
        "tracks" = COALESCE(${tracks ? JSON.stringify(tracks) : null}, "tracks"),
        "currency" = COALESCE(${data.currency ?? null}, "currency"),
        "metadata" = COALESCE(${metadata ?? null}::jsonb, "metadata"),
        "updatedAt" = NOW()
      WHERE "id" = ${id} AND "organizationId" = ${tenant.id}
      RETURNING *
    `

    return NextResponse.json({ success: true, conference: result[0] })
  } catch (error) {
    console.error("Update conference error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    // Check for related records that would prevent deletion
    const relatedCounts = await sql`
      SELECT 
        (SELECT COUNT(*)::int FROM "Submission" WHERE "conferenceId" = ${id}) as "submissions",
        (SELECT COUNT(*)::int FROM "Registration" WHERE "conferenceId" = ${id}) as "registrations",
        (SELECT COUNT(*)::int FROM "Payment" WHERE "conferenceId" = ${id}) as "payments"
    `

    const counts = relatedCounts[0]
    if (counts.submissions > 0 || counts.registrations > 0 || counts.payments > 0) {
      return NextResponse.json(
        {
          error: "Cannot delete conference with existing submissions, registrations, or payments. Archive it instead.",
          details: {
            submissions: counts.submissions,
            registrations: counts.registrations,
            payments: counts.payments,
          },
        },
        { status: 409 },
      )
    }

    // Verify it belongs to this org before deleting
    const existing = await sql`
      SELECT "id" FROM "Conference" WHERE "id" = ${id} AND "organizationId" = ${tenant.id}
    `

    if (existing.length === 0) {
      return NextResponse.json({ error: "Conference not found" }, { status: 404 })
    }

    // Delete related records that are safe to remove
    await sql`DELETE FROM "Session" WHERE "conferenceId" = ${id}`
    await sql`DELETE FROM "RegistrationCategory" WHERE "conferenceId" = ${id}`
    await sql`DELETE FROM "AddOn" WHERE "conferenceId" = ${id}`

    // Delete the conference
    await sql`DELETE FROM "Conference" WHERE "id" = ${id} AND "organizationId" = ${tenant.id}`

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete conference error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
