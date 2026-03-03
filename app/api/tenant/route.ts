import { NextResponse } from "next/server"
import { getTenantContext } from "@/lib/tenant-context"

// Returns tenant context for client-side module filtering

export async function GET() {
  try {
    const tenant = await getTenantContext()

    return NextResponse.json({
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      brandName: tenant.brandName,
      plan: tenant.plan,
      status: tenant.status,
    })
  } catch (error) {
    console.error("[api/tenant] Error getting tenant:", error)
    return NextResponse.json(
      { error: "Failed to get tenant context", slug: "" },
      { status: 500 }
    )
  }
}
