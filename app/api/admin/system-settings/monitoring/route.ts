import { type NextRequest, NextResponse } from "next/server"
import { prisma, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"

const defaultMonitoringSettings = {
  betterStackEnabled: false,
  sentryEnabled: false,
  status: "UNCONFIGURED",
  errorCount: 0,
}

// GET monitoring integration status
export async function GET(request: NextRequest) {
  try {
    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json(defaultMonitoringSettings)
    }

    const cookieStore = await cookies()
    const sessionRole = cookieStore.get("demo_role")?.value

    if (sessionRole !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const monitoring = await prisma.monitoringIntegration.findFirst({
      select: {
        id: true,
        betterStackEnabled: true,
        betterStackSyncedAt: true,
        sentryEnabled: true,
        sentrySyncedAt: true,
        status: true,
        lastError: true,
        errorCount: true,
      },
    })

    if (!monitoring) {
      // Return default monitoring config if not yet created
      return NextResponse.json(defaultMonitoringSettings)
    }

    return NextResponse.json(monitoring)
  } catch (error) {
    console.error("[v0] Error fetching monitoring settings:", error)
    return NextResponse.json(defaultMonitoringSettings)
  }
}

// PUT update monitoring integration
export async function PUT(request: NextRequest) {
  try {
    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const body = await request.json()
      return NextResponse.json({
        ...defaultMonitoringSettings,
        ...body,
        status: body.betterStackEnabled || body.sentryEnabled ? "CONFIGURED" : "UNCONFIGURED",
        message: "Settings saved (demo mode)",
      })
    }

    const cookieStore = await cookies()
    const sessionRole = cookieStore.get("demo_role")?.value

    if (sessionRole !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { betterStackApiKey, betterStackEnabled, sentryDsn, sentryEnabled } = body

    const org = await prisma.organization.findFirst()

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Upsert monitoring integration
    const updated = await prisma.monitoringIntegration.upsert({
      where: { organizationId: org.id },
      create: {
        organizationId: org.id,
        betterStackApiKey,
        betterStackEnabled,
        sentryDsn,
        sentryEnabled,
        status: betterStackEnabled || sentryEnabled ? "CONFIGURED" : "UNCONFIGURED",
      },
      update: {
        ...(betterStackApiKey && { betterStackApiKey }),
        ...(typeof betterStackEnabled === "boolean" && { betterStackEnabled }),
        ...(sentryDsn && { sentryDsn }),
        ...(typeof sentryEnabled === "boolean" && { sentryEnabled }),
        status: betterStackEnabled || sentryEnabled ? "CONFIGURED" : "UNCONFIGURED",
      },
      select: {
        id: true,
        betterStackEnabled: true,
        betterStackSyncedAt: true,
        sentryEnabled: true,
        sentrySyncedAt: true,
        status: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("[v0] Error updating monitoring settings:", error)
    return NextResponse.json({ error: "Failed to update monitoring settings" }, { status: 500 })
  }
}
