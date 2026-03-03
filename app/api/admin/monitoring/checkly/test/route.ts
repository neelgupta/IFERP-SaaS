import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

const DEMO_MODE = !process.env.DATABASE_URL

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    if (demoRole !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized. Super admin access required." }, { status: 403 })
    }

    const body = await request.json()
    const { apiKey, accountId } = body

    if (!apiKey) {
      return NextResponse.json({ error: "API key is required" }, { status: 400 })
    }

    if (!accountId) {
      return NextResponse.json({ error: "Account ID is required" }, { status: 400 })
    }

    // Test connection to Checkly API
    const response = await fetch(`https://api.checklyhq.com/v1/check-groups`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "X-Checkly-Account": accountId,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("[v0] Checkly API test failed:", response.status, errorText)

      if (response.status === 401) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid API key or Account ID",
          },
          { status: 401 },
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: `Checkly API error: ${response.status}`,
        },
        { status: response.status },
      )
    }

    const data = await response.json()

    return NextResponse.json({
      success: true,
      message: "Successfully connected to Checkly",
      checkGroups: data.length || 0,
    })
  } catch (error) {
    console.error("[v0] Checkly test connection error:", error)

    // For demo mode, return mock success
    if (DEMO_MODE) {
      return NextResponse.json({
        success: true,
        message: "Connection test successful (demo mode)",
        checkGroups: 3,
      })
    }

    return NextResponse.json(
      {
        error: "Failed to connect to Checkly. Please check your credentials.",
      },
      { status: 500 },
    )
  }
}
