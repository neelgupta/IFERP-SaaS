import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { id } = await params
    const body = await request.json()

    const existingTemplate = await prisma.emailTemplate.findFirst({
      where: {
        id,
        organizationId: tenant.id,
      },
    })

    if (!existingTemplate) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    const template = await prisma.emailTemplate.update({
      where: { id },
      data: body,
    })

    return NextResponse.json({ template })
  } catch (error) {
    console.error("Update template error:", error)
    return NextResponse.json({ error: "Failed to update template" }, { status: 500 })
  }
}
