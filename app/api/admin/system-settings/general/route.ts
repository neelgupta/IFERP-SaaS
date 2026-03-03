import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

// GET system general settings
export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const org = await prisma.organization.findUnique({
      where: { id: tenant.id },
      select: {
        id: true,
        name: true,
        description: true,
        timezone: true,
        locale: true,
        defaultCurrency: true,
      },
    })

    return NextResponse.json(org || {})
  } catch (error) {
    console.error("[v0] Error fetching general settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

// PUT update system general settings
export async function PUT(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { timezone, locale, defaultCurrency } = body

    const updated = await prisma.organization.update({
      where: { id: tenant.id },
      data: {
        ...(timezone && { timezone }),
        ...(locale && { locale }),
        ...(defaultCurrency && { defaultCurrency }),
      },
      select: {
        id: true,
        timezone: true,
        locale: true,
        defaultCurrency: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("[v0] Error updating general settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
