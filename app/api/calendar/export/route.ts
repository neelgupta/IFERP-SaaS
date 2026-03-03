import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { prisma } from "@/lib/db"
import { format } from "date-fns"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    const conferences = await prisma.conference.findMany({
      where: {
        organizationId: tenant.id,
        isActive: true,
      },
      select: {
        name: true,
        shortName: true,
        startDate: true,
        submissionDeadline: true,
        reviewDeadline: true,
        cameraReadyDeadline: true,
        notificationDate: true,
      },
    })

    const events: string[] = []

    conferences.forEach((conf) => {
      if (conf.startDate) {
        events.push(
          createICalEvent(`${conf.shortName} Conference`, conf.name, new Date(conf.startDate), tenant.brandName),
        )
      }
      if (conf.submissionDeadline) {
        events.push(
          createICalEvent(
            `${conf.shortName} Submission Deadline`,
            `Paper submission deadline for ${conf.name}`,
            new Date(conf.submissionDeadline),
            tenant.brandName,
          ),
        )
      }
      if (conf.reviewDeadline) {
        events.push(
          createICalEvent(
            `${conf.shortName} Review Deadline`,
            `Review deadline for ${conf.name}`,
            new Date(conf.reviewDeadline),
            tenant.brandName,
          ),
        )
      }
      if (conf.cameraReadyDeadline) {
        events.push(
          createICalEvent(
            `${conf.shortName} Camera-Ready Deadline`,
            `Camera-ready submission deadline for ${conf.name}`,
            new Date(conf.cameraReadyDeadline),
            tenant.brandName,
          ),
        )
      }
    })

    const ical = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//${tenant.brandName}//Conference Management//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
${events.join("\n")}
END:VCALENDAR`

    return new NextResponse(ical, {
      headers: {
        "Content-Type": "text/calendar",
        "Content-Disposition": `attachment; filename=${tenant.slug}-calendar.ics`,
      },
    })
  } catch (error) {
    console.error("Calendar export error:", error)
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}

function createICalEvent(summary: string, description: string, date: Date, brandName: string): string {
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@${brandName.toLowerCase().replace(/\s/g, "")}.org`
  const dtstamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'")
  const dtstart = format(date, "yyyyMMdd")

  return `BEGIN:VEVENT
UID:${uid}
DTSTAMP:${dtstamp}
DTSTART;VALUE=DATE:${dtstart}
SUMMARY:${summary}
DESCRIPTION:${description}
END:VEVENT`
}
