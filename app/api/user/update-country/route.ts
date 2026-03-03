import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { country, updatedFrom } = body

    if (!country) {
      return NextResponse.json({ error: "Country is required" }, { status: 400 })
    }

    if (updatedFrom && !["profile", "checkout"].includes(updatedFrom)) {
      return NextResponse.json({ error: "Invalid updatedFrom value. Must be 'profile' or 'checkout'" }, { status: 400 })
    }

    const user = await prisma.user.update({
      where: { id: session.id },
      data: {
        country,
        countryUpdatedAt: new Date(),
        countryUpdatedFrom: updatedFrom || "profile",
      },
    })

    return NextResponse.json({
      success: true,
      message: "Country updated successfully",
      country: user.country,
    })
  } catch (error) {
    console.error("[v0] Update country error:", error)
    return NextResponse.json({ error: "Failed to update country" }, { status: 500 })
  }
}
