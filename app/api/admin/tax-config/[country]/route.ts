import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { getSessionAndTenant } from "@/lib/auth"

export async function GET(request: NextRequest, { params }: { params: { country: string } }) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const config = await prisma.taxConfig.findFirst({
      where: {
        country: params.country,
        organizationId: tenant.id,
      },
    })

    return NextResponse.json({ config })
  } catch (error) {
    console.error("[v0] Error fetching tax config:", error)
    return NextResponse.json({ error: "Failed to fetch tax config" }, { status: 500 })
  }
}
