import { NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { testConnection } from "@/lib/zoho-crm"

export async function POST(request: NextRequest) {
  try {
    const { tenant, organizationId } = await getSessionAndTenant(request)
    const orgId = organizationId || tenant.id

    const result = await testConnection(orgId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Connection failed. Check your credentials." },
        { status: 400 },
      )
    }

    return NextResponse.json({
      success: true,
      orgName: result.orgName || "Connected",
      message: `Successfully connected to Zoho CRM${result.orgName ? ` (${result.orgName})` : ""}`,
    })
  } catch (error: any) {
    console.error("Zoho test connection error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Connection failed" },
      { status: 500 },
    )
  }
}
