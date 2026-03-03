import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const templates = await sql`
      SELECT * FROM "WhatsAppTemplate"
      WHERE "organizationId" = ${session.organizationId}
      ORDER BY "createdAt" DESC
    `

    return NextResponse.json({ templates })
  } catch (error) {
    console.error("Failed to fetch templates:", error)
    return NextResponse.json({ error: "Failed to fetch templates" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is admin
    if (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { 
      name, 
      content, 
      category, 
      language, 
      variables,
      // New fields
      headerType,
      headerContent,
      headerMediaUrl,
      footerText,
      buttons,
      ttl,
      sampleValues,
      templateType
    } = body

    if (!name || !content) {
      return NextResponse.json({ error: "Name and content are required" }, { status: 400 })
    }

    // Validate template name (WhatsApp requires lowercase alphanumeric and underscores)
    const nameRegex = /^[a-z0-9_]+$/
    if (!nameRegex.test(name)) {
      return NextResponse.json({ 
        error: "Template name must be lowercase letters, numbers, and underscores only" 
      }, { status: 400 })
    }

    // Check for duplicate name
    const existing = await sql`
      SELECT id FROM "WhatsAppTemplate"
      WHERE "organizationId" = ${session.organizationId}
      AND name = ${name}
    `

    if (existing.length > 0) {
      return NextResponse.json({ error: "A template with this name already exists" }, { status: 400 })
    }

    const [template] = await sql`
      INSERT INTO "WhatsAppTemplate" (
        "organizationId",
        name,
        content,
        category,
        language,
        variables,
        "headerType",
        "headerContent",
        "headerMediaUrl",
        "footerText",
        buttons,
        ttl,
        "sampleValues",
        "templateType",
        "providerStatus",
        "isActive"
      ) VALUES (
        ${session.organizationId},
        ${name},
        ${content},
        ${category || "utility"},
        ${language || "en"},
        ${JSON.stringify(variables || [])},
        ${headerType || "none"},
        ${headerContent || null},
        ${headerMediaUrl || null},
        ${footerText || null},
        ${buttons ? JSON.stringify(buttons) : null},
        ${ttl || null},
        ${sampleValues ? JSON.stringify(sampleValues) : null},
        ${templateType || "custom"},
        'draft',
        true
      )
      RETURNING *
    `

    return NextResponse.json({ template })
  } catch (error) {
    console.error("Failed to create template:", error)
    return NextResponse.json({ error: "Failed to create template" }, { status: 500 })
  }
}
