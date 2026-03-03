import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const [template] = await sql`
      SELECT * FROM "WhatsAppTemplate"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
    `

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    return NextResponse.json({ template })
  } catch (error) {
    console.error("Failed to fetch template:", error)
    return NextResponse.json({ error: "Failed to fetch template" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { id } = await params
    const body = await request.json()
    const { name, content, category, language, variables } = body

    // Check if template exists and belongs to org
    const [existing] = await sql`
      SELECT * FROM "WhatsAppTemplate"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
    `

    if (!existing) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    // Only allow editing draft or rejected templates
    if (existing.providerStatus !== "draft" && existing.providerStatus !== "rejected") {
      return NextResponse.json(
        { error: "Cannot edit approved or pending templates" },
        { status: 400 }
      )
    }

    const [template] = await sql`
      UPDATE "WhatsAppTemplate"
      SET
        name = COALESCE(${name}, name),
        content = COALESCE(${content}, content),
        category = COALESCE(${category}, category),
        language = COALESCE(${language}, language),
        variables = COALESCE(${JSON.stringify(variables)}, variables),
        "providerStatus" = 'draft',
        "updatedAt" = NOW()
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
      RETURNING *
    `

    return NextResponse.json({ template })
  } catch (error) {
    console.error("Failed to update template:", error)
    return NextResponse.json({ error: "Failed to update template" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { id } = await params

    const [deleted] = await sql`
      DELETE FROM "WhatsAppTemplate"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
      RETURNING id
    `

    if (!deleted) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete template:", error)
    return NextResponse.json({ error: "Failed to delete template" }, { status: 500 })
  }
}
