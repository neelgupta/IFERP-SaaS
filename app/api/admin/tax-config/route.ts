import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    const body = await request.json()

    const config = await prisma.taxConfig.upsert({
      where: {
        organizationId_country: {
          organizationId: tenant.id,
          country: body.country,
        },
      },
      update: body,
      create: {
        ...body,
        organizationId: tenant.id,
      },
    })

    return NextResponse.json({ config })
  } catch (error) {
    console.error("[v0] Error saving tax config:", error)
    return NextResponse.json({ error: "Failed to save tax config" }, { status: 500 })
  }
}
