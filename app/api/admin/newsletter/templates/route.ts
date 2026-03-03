import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

// GET - List templates
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const activeOnly = searchParams.get("active") === "true"

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    let templates
    if (category && activeOnly) {
      templates = await sql`
        SELECT * FROM newsletter_templates
        WHERE organization_id = ${tenant.id}::uuid
          AND category = ${category}
          AND is_active = true
        ORDER BY created_at DESC
      `
    } else if (category) {
      templates = await sql`
        SELECT * FROM newsletter_templates
        WHERE organization_id = ${tenant.id}::uuid
          AND category = ${category}
        ORDER BY created_at DESC
      `
    } else if (activeOnly) {
      templates = await sql`
        SELECT * FROM newsletter_templates
        WHERE organization_id = ${tenant.id}::uuid
          AND is_active = true
        ORDER BY created_at DESC
      `
    } else {
      templates = await sql`
        SELECT * FROM newsletter_templates
        WHERE organization_id = ${tenant.id}::uuid
        ORDER BY created_at DESC
      `
    }

    // Transform snake_case to camelCase for frontend
    const formattedTemplates = (templates || []).map((t: any) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
      htmlContent: t.html_content,
      thumbnailUrl: t.thumbnail_url,
      isActive: t.is_active,
      isDefault: t.is_default,
      usageCount: t.usage_count || 0,
      createdAt: t.created_at,
      createdByName: t.created_by_name,
    }))

    return NextResponse.json({
      templates: formattedTemplates,
      total: formattedTemplates.length,
    })
  } catch (error) {
    console.error("[Newsletter Templates] GET error:", error)
    return NextResponse.json({ error: "Failed to fetch templates" }, { status: 500 })
  }
}

// POST - Create template
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, category, htmlContent, thumbnailUrl, isDefault } = body

    if (!name || !htmlContent) {
      return NextResponse.json({ error: "Name and HTML content are required" }, { status: 400 })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // If setting as default, unset other defaults
    if (isDefault) {
      await sql`
        UPDATE newsletter_templates
        SET is_default = false
        WHERE organization_id = ${tenant.id}::uuid AND is_default = true
      `
    }

    const result = await sql`
      INSERT INTO newsletter_templates (
        organization_id, name, description, category, html_content,
        thumbnail_url, is_default, created_by_id, created_by_name
      ) VALUES (
        ${tenant.id}::uuid, ${name}, ${description || null}, ${category || "GENERAL"},
        ${htmlContent}, ${thumbnailUrl || null}, ${isDefault || false}, 
        ${session.id}::uuid, ${session.firstName ? session.firstName + ' ' + (session.lastName || '') : session.email}
      )
      RETURNING *
    `

    const template = result[0]

    return NextResponse.json({
      template: {
        id: template.id,
        name: template.name,
        description: template.description,
        category: template.category,
        htmlContent: template.html_content,
        thumbnailUrl: template.thumbnail_url,
        isActive: template.is_active,
        isDefault: template.is_default,
        usageCount: 0,
        createdAt: template.created_at,
        createdByName: template.created_by_name,
      },
      message: "Template created successfully",
    })
  } catch (error) {
    console.error("[Newsletter Templates] POST error:", error)
    return NextResponse.json({ error: "Failed to create template" }, { status: 500 })
  }
}

// PUT - Update template
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, category, htmlContent, thumbnailUrl, isActive, isDefault } = body

    if (!id) {
      return NextResponse.json({ error: "Template ID is required" }, { status: 400 })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    // If setting as default, unset other defaults
    if (isDefault) {
      await sql`
        UPDATE newsletter_templates
        SET is_default = false
        WHERE organization_id = ${tenant.id}::uuid AND is_default = true AND id != ${id}::uuid
      `
    }

    const result = await sql`
      UPDATE newsletter_templates
      SET 
        name = COALESCE(${name}, name),
        description = COALESCE(${description}, description),
        category = COALESCE(${category}, category),
        html_content = COALESCE(${htmlContent}, html_content),
        thumbnail_url = COALESCE(${thumbnailUrl}, thumbnail_url),
        is_active = COALESCE(${isActive}, is_active),
        is_default = COALESCE(${isDefault}, is_default),
        updated_at = NOW()
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
      RETURNING *
    `

    if (!result || result.length === 0) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    const template = result[0]

    return NextResponse.json({
      template: {
        id: template.id,
        name: template.name,
        description: template.description,
        category: template.category,
        htmlContent: template.html_content,
        thumbnailUrl: template.thumbnail_url,
        isActive: template.is_active,
        isDefault: template.is_default,
        usageCount: template.usage_count || 0,
        createdAt: template.created_at,
        createdByName: template.created_by_name,
      },
      message: "Template updated successfully",
    })
  } catch (error) {
    console.error("[Newsletter Templates] PUT error:", error)
    return NextResponse.json({ error: "Failed to update template" }, { status: 500 })
  }
}

// DELETE - Delete template
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Template ID is required" }, { status: 400 })
    }

    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 })
    }

    const sql = neon(process.env.DATABASE_URL)

    await sql`
      DELETE FROM newsletter_templates
      WHERE id = ${id}::uuid AND organization_id = ${tenant.id}::uuid
    `

    return NextResponse.json({ success: true, message: "Template deleted successfully" })
  } catch (error) {
    console.error("[Newsletter Templates] DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete template" }, { status: 500 })
  }
}
