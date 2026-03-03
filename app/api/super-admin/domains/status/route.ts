import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"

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

    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        brandName: true,
        subdomain: true,
        primaryDomain: true,
        domainVerified: true,
        domainVerificationToken: true,
        updatedAt: true,
      },
    })

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    return NextResponse.json(org)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
