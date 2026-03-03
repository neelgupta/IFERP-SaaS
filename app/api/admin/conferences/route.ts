import { type NextRequest, NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getTenantFromRequest } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (
      !session ||
      !hasRole(session, ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"])
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Use session.organizationId as the source of truth (set during login from the actual user record).
    // The tenant resolved from the request may be wrong on localhost / preview environments
    // where middleware defaults to "default-org-id".
    let organizationId = session.organizationId;
    if (!organizationId || organizationId === "default-org-id") {
    const tenant = await getTenantFromRequest(request);
      organizationId = tenant.id;
    }

    console.log(
      "[admin/conferences] GET - session.organizationId:",
      session.organizationId,
      "resolved organizationId:",
      organizationId,
    );

    const conferences = await sql`
      SELECT 
        c."id",
        c."name",
        c."slug",
        c."conferenceCode",
        c."shortDescription",
        c."description",
        c."venue",
        c."address",
        c."city",
        c."country",
        c."startDate",
        c."endDate",
        c."submissionDeadline",
        c."reviewDeadline",
        c."registrationDeadline",
        c."earlyBirdDeadline",
        c."earlyBirdFee",
        c."registrationFee",
        c."websiteUrl",
        c."logoUrl",
        c."bannerUrl",
        c."status",
        c."isPublished",
        c."isVirtual",
        c."tracks",
        c."currency",
        c."maxAttendees",
        c."currentAttendees",
        c."metadata",
        c."settings",
        c."contactEmail",
        c."createdAt",
        c."updatedAt",
        c."createdBy",
        (SELECT COUNT(*)::int FROM "Submission" s WHERE s."conferenceId" = c."id") as "submissionCount",
        (SELECT COUNT(*)::int FROM "Session" s WHERE s."conferenceId" = c."id") as "sessionCount",
        (SELECT COUNT(*)::int FROM "Registration" r WHERE r."conferenceId" = c."id") as "registrationCount",
        (SELECT COUNT(*)::int FROM "Submission" s WHERE s."conferenceId" = c."id" AND s."status" = 'ACCEPTED') as "acceptedCount"
      FROM "Conference" c
      WHERE c."organizationId" = ${organizationId}
      ORDER BY c."createdAt" DESC
    `;

    return NextResponse.json({ conferences });
  } catch (error) {
    console.error("Fetch conferences error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conferences" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (
      !session ||
      !hasRole(session, ["ADMIN", "SUPERADMIN", "EVENT_OPS", "EVENT_MANAGER"])
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tenant = await getTenantFromRequest(request);

    const conferenceCountResult = await sql`
      SELECT COUNT(*)::int as count FROM "Conference" WHERE "organizationId" = ${tenant.id}
    `;
    const conferenceCount = conferenceCountResult[0]?.count || 0;

    const maxConf = tenant.maxConferences || 10;
    if (maxConf > 0 && conferenceCount >= maxConf) {
      return NextResponse.json(
        {
          error: `Conference limit reached (${maxConf}). Please upgrade your plan.`,
        },
        { status: 403 },
      );
    }

    const data = await request.json();

    if (!data.name) {
      return NextResponse.json(
        { error: "Conference name is required" },
        { status: 400 },
      );
    }

    // Generate slug from name
    const slug = data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    // Auto-set isPublished = true when conference is created with an active status
    const activeStatuses = [
      "SUBMISSIONS_OPEN",
      "REGISTRATION_OPEN",
      "UNDER_REVIEW",
      "IN_PROGRESS",
      "ONGOING",
    ];
    const shouldAutoPublish =
      data.status && activeStatuses.includes(data.status);

    // Parse tracks from comma-separated string to JSON array of {id, name} objects
    const tracks = data.tracks
      ? typeof data.tracks === "string"
        ? data.tracks
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
            .map((name: string) => ({
              id: name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, ""),
              name,
            }))
        : Array.isArray(data.tracks)
          ? data.tracks.map((t: unknown) =>
              typeof t === "string"
                ? {
                    id: t
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, ""),
                    name: t,
                  }
                : t,
            )
          : data.tracks
      : null;

    // Store student fee in metadata
    const metadata = data.studentFee
      ? JSON.stringify({ studentFee: Number(data.studentFee) || 0 })
      : null;

    const tracksJson = tracks ? JSON.stringify(tracks) : null;
    const metadataJson = metadata || null;

    const result = await sql`
      INSERT INTO "Conference" (
        "organizationId",
        "name",
        "slug",
        "conferenceCode",
        "shortDescription",
        "description",
        "venue",
        "address",
        "city",
        "country",
        "startDate",
        "endDate",
        "submissionDeadline",
        "reviewDeadline",
        "registrationDeadline",
        "earlyBirdDeadline",
        "earlyBirdFee",
        "registrationFee",
        "websiteUrl",
        "contactEmail",
        "tracks",
        "currency",
        "metadata",
        "status",
        "isPublished",
        "createdBy"
      ) VALUES (
        ${tenant.id},
        ${data.name},
        ${slug},
        ${data.conferenceCode || null},
        ${data.shortDescription || null},
        ${data.description || null},
        ${data.venue || null},
        ${data.address || null},
        ${data.city || null},
        ${data.country || null},
        ${data.startDate ? new Date(data.startDate) : null},
        ${data.endDate ? new Date(data.endDate) : null},
        ${data.submissionDeadline ? new Date(data.submissionDeadline) : null},
        ${data.reviewDeadline ? new Date(data.reviewDeadline) : null},
        ${data.registrationDeadline ? new Date(data.registrationDeadline) : null},
        ${data.earlyBirdDeadline ? new Date(data.earlyBirdDeadline) : null},
        ${data.earlyBirdFee ? Number(data.earlyBirdFee) : null},
        ${data.registrationFee ? Number(data.registrationFee) : null},
        ${data.websiteUrl || null},
        ${data.contactEmail || null},
        ${tracksJson}::jsonb,
        ${data.currency || "INR"},
        ${metadataJson}::jsonb,
        ${data.status || "DRAFT"},
        ${shouldAutoPublish || false},
        ${session.id}
      )
      RETURNING *
    `;

    return NextResponse.json({ success: true, conference: result[0] });
  } catch (error) {
    console.error("[v0] Create conference error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
