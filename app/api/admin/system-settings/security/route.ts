import { type NextRequest, NextResponse } from "next/server"
import { prisma, DEMO_MODE } from "@/lib/db"
import { cookies } from "next/headers"

const defaultSecuritySettings = {
  id: "demo-org",
  requireEmailVerification: true,
  sessionTimeout: 30,
  maxLoginAttempts: 5,
  ssoEnabled: false,
  twoFactorRequired: false,
  ipWhitelist: null,
}

// GET security settings
export async function GET(request: NextRequest) {
  try {
    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json(defaultSecuritySettings)
    }

    const cookieStore = await cookies()
    const sessionRole = cookieStore.get("demo_role")?.value

    if (sessionRole !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const org = await prisma.organization.findFirst({
      select: {
        id: true,
        requireEmailVerification: true,
        sessionTimeout: true,
        maxLoginAttempts: true,
        ssoEnabled: true,
        twoFactorRequired: true,
        ipWhitelist: true,
      },
    })

    return NextResponse.json(org || defaultSecuritySettings)
  } catch (error) {
    console.error("[v0] Error fetching security settings:", error)
    return NextResponse.json(defaultSecuritySettings)
  }
}

// PUT update security settings
export async function PUT(request: NextRequest) {
  try {
    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const body = await request.json()
      return NextResponse.json({
        ...defaultSecuritySettings,
        ...body,
        message: "Settings saved (demo mode)",
      })
    }

    const cookieStore = await cookies()
    const sessionRole = cookieStore.get("demo_role")?.value

    if (sessionRole !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { requireEmailVerification, sessionTimeout, maxLoginAttempts, ssoEnabled, twoFactorRequired, ipWhitelist } =
      body

    // Validate sessionTimeout
    if (sessionTimeout && (sessionTimeout < 1 || sessionTimeout > 90)) {
      return NextResponse.json({ error: "Session timeout must be between 1 and 90 days" }, { status: 400 })
    }

    // Validate maxLoginAttempts
    if (maxLoginAttempts && (maxLoginAttempts < 3 || maxLoginAttempts > 10)) {
      return NextResponse.json({ error: "Max login attempts must be between 3 and 10" }, { status: 400 })
    }

    // Validate IP whitelist format (comma-separated IPs)
    if (ipWhitelist) {
      const ips = ipWhitelist.split(",").map((ip: string) => ip.trim())
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$|^([\da-f]{0,4}:){2,7}[\da-f]{0,4}$/i
      for (const ip of ips) {
        if (ip && !ipRegex.test(ip)) {
          return NextResponse.json({ error: `Invalid IP address: ${ip}` }, { status: 400 })
        }
      }
    }

    const org = await prisma.organization.findFirst()

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    const updated = await prisma.organization.update({
      where: { id: org.id },
      data: {
        ...(typeof requireEmailVerification === "boolean" && { requireEmailVerification }),
        ...(sessionTimeout && { sessionTimeout }),
        ...(maxLoginAttempts && { maxLoginAttempts }),
        ...(typeof ssoEnabled === "boolean" && { ssoEnabled }),
        ...(typeof twoFactorRequired === "boolean" && { twoFactorRequired }),
        ...(ipWhitelist !== undefined && { ipWhitelist: ipWhitelist || null }),
      },
      select: {
        id: true,
        requireEmailVerification: true,
        sessionTimeout: true,
        maxLoginAttempts: true,
        ssoEnabled: true,
        twoFactorRequired: true,
        ipWhitelist: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("[v0] Error updating security settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
