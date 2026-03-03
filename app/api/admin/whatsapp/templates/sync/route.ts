import { NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { neon } from "@neondatabase/serverless"
import { getWhatsAppProvider } from "@/lib/whatsapp/provider-factory"

export async function POST() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId
    const sql = neon(process.env.DATABASE_URL!)

    // Get WhatsApp config
    const configs = await sql`
      SELECT *
      FROM "WhatsAppConfig"
      WHERE "organizationId" = ${organizationId} AND "isActive" = true
      LIMIT 1
    `

    if (configs.length === 0) {
      return NextResponse.json({ error: "WhatsApp not configured" }, { status: 400 })
    }

    const config = configs[0] as any
    const provider = getWhatsAppProvider(config)

    // Fetch templates from Msg91
    if (!provider.getTemplates) {
      return NextResponse.json({ error: "Provider does not support template sync" }, { status: 400 })
    }

    const result = await provider.getTemplates()
    console.log("[v0] getTemplates result:", JSON.stringify({ success: result.success, count: result.templates?.length, error: result.error, firstTemplate: result.templates?.[0] }))

    if (!result.success) {
      return NextResponse.json({ error: result.error || "Failed to fetch templates from provider" }, { status: 500 })
    }

    if (result.templates.length === 0) {
      return NextResponse.json({
        success: true,
        synced: 0,
        created: 0,
        total: 0,
        message: "No templates found on provider. Make sure templates exist in your Msg91 dashboard.",
      })
    }

    console.log("[v0] Syncing", result.templates.length, "templates from provider")

    let synced = 0
    let created = 0

    for (const template of result.templates) {
      if (!template.name) continue

      // Check if template already exists in our DB (match by name)
      const existing = await sql`
        SELECT id, "providerStatus" FROM "WhatsAppTemplate"
        WHERE "organizationId" = ${organizationId} AND name = ${template.name}
        LIMIT 1
      `

      if (existing.length > 0) {
        // Update existing template's provider status
        await sql`
          UPDATE "WhatsAppTemplate"
          SET 
            "providerStatus" = ${template.status},
            "providerTemplateId" = ${template.providerTemplateId || null},
            "updatedAt" = NOW()
          WHERE id = ${existing[0].id}
        `
        synced++
      } else {
        // Create new template from provider
        const id = `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`

        // Extract variables from content
        const varMatches = (template.content || '').match(/\{\{([^}]+)\}\}/g)
        const variables = varMatches
          ? varMatches.map((m: string) => m.replace(/\{\{|\}\}/g, ""))
          : []

        await sql`
          INSERT INTO "WhatsAppTemplate" (
            id, "organizationId", name, content, variables, category,
            language, "providerTemplateId", "providerStatus", "isActive",
            "createdAt", "updatedAt"
          ) VALUES (
            ${id}, ${organizationId}, ${template.name}, ${template.content || ''},
            ${JSON.stringify(variables)}::jsonb, ${template.category},
            ${template.language}, ${template.providerTemplateId || null},
            ${template.status}, true, NOW(), NOW()
          )
        `
        created++
      }
    }

    return NextResponse.json({
      success: true,
      synced,
      created,
      total: result.templates.length,
      message: `Synced ${synced} existing, created ${created} new templates`,
      providerTemplates: result.templates,
    })
  } catch (error: any) {
    console.error("[v0] Template sync error:", error?.message || error)
    return NextResponse.json(
      { error: error?.message || "Failed to sync templates" },
      { status: 500 }
    )
  }
}
