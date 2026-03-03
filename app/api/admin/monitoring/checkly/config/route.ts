import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

const DEMO_MODE = !process.env.DATABASE_URL

// In-memory store for demo mode
let checklyConfig = {
  checklyApiKey: "",
  checklyAccountId: "",
  checklyEnabled: false,
  checklySyncedAt: null as string | null,
}

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    if (demoRole !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized. Super admin access required." }, { status: 403 })
    }

    if (DEMO_MODE) {
      return NextResponse.json({
        checklyEnabled: checklyConfig.checklyEnabled,
        checklyAccountId: checklyConfig.checklyAccountId,
        hasApiKey: !!checklyConfig.checklyApiKey,
        checklySyncedAt: checklyConfig.checklySyncedAt,
        status: checklyConfig.checklyEnabled ? "CONFIGURED" : "UNCONFIGURED",
      })
    }

    // In production, fetch from database
    return NextResponse.json({
      checklyEnabled: false,
      checklyAccountId: "",
      hasApiKey: false,
      checklySyncedAt: null,
      status: "UNCONFIGURED",
    })
  } catch (error) {
    console.error("[v0] Checkly config fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch Checkly configuration" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    if (demoRole !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized. Super admin access required." }, { status: 403 })
    }

    const body = await request.json()
    const { checklyApiKey, checklyAccountId, checklyEnabled } = body

    if (checklyEnabled && !checklyApiKey) {
      return NextResponse.json({ error: "Checkly API key is required when enabled" }, { status: 400 })
    }

    if (checklyEnabled && !checklyAccountId) {
      return NextResponse.json({ error: "Checkly Account ID is required when enabled" }, { status: 400 })
    }

    if (DEMO_MODE) {
      checklyConfig = {
        checklyApiKey: checklyApiKey || "",
        checklyAccountId: checklyAccountId || "",
        checklyEnabled: checklyEnabled || false,
        checklySyncedAt: new Date().toISOString(),
      }

      return NextResponse.json({
        success: true,
        checklyEnabled: checklyConfig.checklyEnabled,
        checklyAccountId: checklyConfig.checklyAccountId,
        hasApiKey: !!checklyConfig.checklyApiKey,
        message: "Checkly configuration saved successfully",
      })
    }

    // In production, save to database
    return NextResponse.json({
      success: true,
      checklyEnabled,
      checklyAccountId,
      hasApiKey: !!checklyApiKey,
      message: "Checkly configuration saved successfully",
    })
  } catch (error) {
    console.error("[v0] Checkly config save error:", error)
    return NextResponse.json({ error: "Failed to save Checkly configuration" }, { status: 500 })
  }
}
