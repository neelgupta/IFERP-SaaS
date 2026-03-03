import { type NextRequest, NextResponse } from "next/server"
import { testAdapterConnection } from "@/lib/sync/adapter-factory"

// Test connection to external data source
export async function POST(request: NextRequest) {
  try {
    const { sourceType, connectionConfig } = await request.json()

    if (!sourceType) {
      return NextResponse.json({ error: "Source type is required" }, { status: 400 })
    }

    if (!connectionConfig?.apiUrl) {
      return NextResponse.json({ error: "API endpoint URL is required" }, { status: 400 })
    }

    try {
      new URL(connectionConfig.apiUrl)
    } catch {
      return NextResponse.json({ error: "Invalid API endpoint URL format" }, { status: 400 })
    }

    if (connectionConfig.authType && connectionConfig.authType !== "none") {
      if (!connectionConfig.apiKey) {
        return NextResponse.json(
          {
            error: `${connectionConfig.authType === "basic" ? "Credentials" : "API key/token"} is required for ${connectionConfig.authType} authentication`,
          },
          { status: 400 },
        )
      }

      // Validate basic auth format
      if (connectionConfig.authType === "basic" && !connectionConfig.apiKey.includes(":")) {
        return NextResponse.json(
          {
            error: "Basic auth credentials must be in username:password format",
          },
          { status: 400 },
        )
      }
    }

    // Test the connection
    const result = await testAdapterConnection(sourceType, connectionConfig)

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Connection test failed",
        },
        { status: 400 },
      )
    }

    return NextResponse.json({
      success: true,
      message: `Successfully connected to ${sourceType}`,
      fields: result.fields || [],
    })
  } catch (error: any) {
    console.error("[Test Connection] Error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Connection test failed",
      },
      { status: 500 },
    )
  }
}
