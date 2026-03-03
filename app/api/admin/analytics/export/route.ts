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
    const range = searchParams.get("range") || "30d"
    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const submissions = await prisma.submission.findMany({
      where: {
        organizationId: tenant.id,
        createdAt: { gte: startDate },
      },
      include: {
        author: { select: { firstName: true, lastName: true, email: true } },
        conference: { select: { shortName: true } },
        track: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    })

    // Generate CSV
    const headers = [
      "ID",
      "Title",
      "Author",
      "Email",
      "Conference",
      "Track",
      "Type",
      "Status",
      "Plagiarism Score",
      "Submitted Date",
    ]

    const rows = submissions.map((s) => [
      s.id,
      `"${s.title.replace(/"/g, '""')}"`,
      `${s.author.firstName} ${s.author.lastName}`,
      s.author.email,
      s.conference.shortName,
      s.track?.name || "N/A",
      s.type,
      s.status,
      s.plagiarismScore?.toFixed(1) || "N/A",
      s.submittedAt?.toISOString().split("T")[0] || "Draft",
    ])

    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="submissions-report-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    })
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}
