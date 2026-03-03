import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSessionAndTenant } from "@/lib/api-helpers"

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Fetch contact information
    const org = await prisma.organization.findUnique({
      where: { id: tenant.id },
      select: {
        id: true,
        supportEmail: true,
        contactEmail: true,
      },
    })

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    return NextResponse.json(org)
  } catch (error) {
    console.error("[v0] Error fetching contact information:", error)
    return NextResponse.json({ error: "Failed to fetch contact information" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { supportEmail, contactEmail } = body

    // Validate emails
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (supportEmail && !emailRegex.test(supportEmail)) {
      return NextResponse.json({ error: "Invalid support email format" }, { status: 400 })
    }
    if (contactEmail && !emailRegex.test(contactEmail)) {
      return NextResponse.json({ error: "Invalid contact email format" }, { status: 400 })
    }

    const updatedOrg = await prisma.organization.update({
      where: { id: tenant.id },
      data: {
        ...(supportEmail && { supportEmail }),
        ...(contactEmail && { contactEmail }),
      },
      select: {
        id: true,
        supportEmail: true,
        contactEmail: true,
      },
    })

    return NextResponse.json(updatedOrg)
  } catch (error) {
    console.error("[v0] Error updating contact information:", error)
    return NextResponse.json({ error: "Failed to update contact information" }, { status: 500 })
  }
}
