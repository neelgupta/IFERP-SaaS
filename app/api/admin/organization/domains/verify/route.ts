import { NextResponse, type NextRequest } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { verifyDomainDetailed } from "@/lib/domain-management"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const result = await verifyDomainDetailed(tenant.id)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
