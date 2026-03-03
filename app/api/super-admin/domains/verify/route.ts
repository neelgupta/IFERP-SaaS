import { NextResponse } from "next/server"
import { verifyDomainDetailed } from "@/lib/domain-management"
import { cookies } from "next/headers"

export async function POST(request: Request) {
  try {
    // Check super admin authentication
    const cookieStore = cookies()
    const role = cookieStore.get("demo_role")?.value

    if (role !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { organizationId } = await request.json()

    if (!organizationId) {
      return NextResponse.json({ error: "Organization ID required" }, { status: 400 })
    }

    const result = await verifyDomainDetailed(organizationId)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
