import { NextResponse } from "next/server"
import { getTenantContext } from "@/lib/tenant-context"

export async function GET() {
  try {
    const tenant = await getTenantContext()

    return NextResponse.json({
      id: tenant.id,
      name: tenant.name,
      brandName: tenant.brandName,
      logoUrl: tenant.logoUrl,
      primaryColor: tenant.primaryColor,
      secondaryColor: tenant.secondaryColor,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
