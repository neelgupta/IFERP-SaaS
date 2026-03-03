import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // In production, fetch from database
    // const config = await prisma.exchangeRateConfig.findFirst({
    //   where: { organizationId: tenant.id }
    // })
    // const history = await prisma.exchangeRate.findMany({
    //   where: { organizationId: tenant.id },
    //   orderBy: { createdAt: 'desc' },
    //   take: 10,
    // })

    // Mock response for now
    return NextResponse.json({
      config: {
        managementMode: "manual",
        currentRate: 83.0,
      },
      history: [],
      message: "Exchange rate configuration retrieved",
    })
  } catch (error) {
    console.error("Get exchange rate error:", error)
    return NextResponse.json({ error: "Failed to get exchange rate" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { mode, rate, config } = body

    // In production, save to database
    // if (mode === 'manual' && rate) {
    //   await prisma.exchangeRate.create({
    //     data: {
    //       organizationId: tenant.id,
    //       fromCurrency: 'USD',
    //       toCurrency: 'INR',
    //       rate,
    //       source: 'manual',
    //       updatedBy: session.email,
    //     },
    //   })
    // }

    console.log("[v0] Saving exchange rate:", { mode, rate, config })

    return NextResponse.json({
      success: true,
      message: "Exchange rate updated successfully",
    })
  } catch (error) {
    console.error("Update exchange rate error:", error)
    return NextResponse.json({ error: "Failed to update exchange rate" }, { status: 500 })
  }
}
