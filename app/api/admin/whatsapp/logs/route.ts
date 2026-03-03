import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session"
import { Msg91Provider } from "@/lib/whatsapp/providers/msg91"

export async function GET(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const { searchParams } = new URL(request.url)
    
    const startDate = searchParams.get("startDate") || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
    const endDate = searchParams.get("endDate") || new Date().toISOString().split("T")[0]
    const status = searchParams.get("status") || undefined
    const phoneNumber = searchParams.get("phoneNumber") || undefined
    const templateName = searchParams.get("templateName") || undefined
    const page = parseInt(searchParams.get("page") || "1", 10)
    const limit = parseInt(searchParams.get("limit") || "50", 10)

    console.log("[v0] Fetching WhatsApp logs for org:", organizationId)
    console.log("[v0] Date range:", startDate, "to", endDate)

    // Get WhatsApp config for this organization
    const configs = await sql`
      SELECT * FROM "WhatsAppConfig"
      WHERE "organizationId" = ${organizationId}::uuid
      AND "isActive" = true
      LIMIT 1
    `

    console.log("[v0] Found configs:", configs.length)

    if (configs.length === 0) {
      return NextResponse.json({ 
        error: "WhatsApp not configured",
        logs: [],
        total: 0,
        page,
        limit
      }, { status: 200 })
    }

    const config = configs[0]

    if (config.provider !== "msg91") {
      return NextResponse.json({ 
        error: "Logs are only supported for MSG91 provider",
        logs: [],
        total: 0,
        page,
        limit
      }, { status: 200 })
    }

    // Initialize MSG91 provider and fetch logs
    const provider = new Msg91Provider({
      apiKey: config.apiKey,
      senderId: config.senderId,
    })

    const result = await provider.getLogs({
      startDate,
      endDate,
      status,
      phoneNumber,
      templateName,
      page,
      limit,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.log("[v0] WhatsApp logs API error:", error)
    console.log("[v0] Error message:", error instanceof Error ? error.message : String(error))
    console.log("[v0] Error stack:", error instanceof Error ? error.stack : "No stack")
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : "Failed to fetch logs",
      logs: [],
      total: 0,
      page: 1,
      limit: 50
    }, { status: 500 })
  }
}
