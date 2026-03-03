import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status")
    const conference = searchParams.get("conference")
    const ids = searchParams.get("ids")?.split(",").filter(Boolean)

    const where: any = {
      organizationId: tenant.id,
    }
    if (ids && ids.length > 0) {
      where.id = { in: ids }
    }
    if (status && status !== "all") {
      where.status = status
    }
    if (conference && conference !== "all") {
      where.conferenceId = conference
    }

    const submissions = await prisma.submission.findMany({
      where,
      include: {
        author: true,
        conference: true,
        track: true,
        coAuthors: true,
      },
      orderBy: { createdAt: "desc" },
    })

    // Generate CSV
    const headers = [
      "ID",
      "Title",
      "Type",
      "Status",
      "Author Name",
      "Author Email",
      "Conference",
      "Track",
      "Co-Authors",
      "Keywords",
      "Submitted At",
      "Created At",
    ]

    const rows = submissions.map((sub) => [
      sub.id,
      `"${sub.title.replace(/"/g, '""')}"`,
      sub.type,
      sub.status,
      `"${sub.author.firstName || ""} ${sub.author.lastName || ""}"`,
      sub.author.email,
      sub.conference.shortName,
      sub.track?.name || "",
      sub.coAuthors.map((ca) => `${ca.firstName} ${ca.lastName}`).join("; "),
      sub.keywords.join("; "),
      sub.submittedAt?.toISOString() || "",
      sub.createdAt.toISOString(),
    ])

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="submissions-export.csv"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
