import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import { getWhatsAppProvider } from "@/lib/whatsapp/provider-factory"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session?.organizationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { id } = await params

    // Get the template
    const [template] = await sql`
      SELECT * FROM "WhatsAppTemplate"
      WHERE id = ${id} AND "organizationId" = ${session.organizationId}
    `

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 })
    }

    if (template.providerStatus !== "draft" && template.providerStatus !== "rejected") {
      return NextResponse.json(
        { error: "Template is already submitted or approved" },
        { status: 400 }
      )
    }

    // Get WhatsApp config for the org
    const [config] = await sql`
      SELECT * FROM "WhatsAppConfig"
      WHERE "organizationId" = ${session.organizationId}
      AND "isActive" = true
    `

    if (!config) {
      return NextResponse.json(
        { error: "WhatsApp is not configured for this organization" },
        { status: 400 }
      )
    }

    try {
      // Get provider and submit template
      const provider = getWhatsAppProvider(config)
      const result = await provider.submitTemplate({
        name: template.name,
        content: template.content,
        category: template.category,
        language: template.language || 'en',
        variables: template.variables || [],
        headerType: template.headerType || 'none',
        headerContent: template.headerContent,
        headerMediaUrl: template.headerMediaUrl,
        footerText: template.footerText,
        buttons: template.buttons || [],
        sampleValues: template.sampleValues || undefined,
        ttl: template.ttl,
      })

      // Check if submission was successful
      if (!result.success) {
        const errorMsg = result.error || "Provider rejected the template"
        console.log("[v0] Msg91 template submit failed:", errorMsg)
        return NextResponse.json(
          { error: `Template submission failed: ${errorMsg}` },
          { status: 400 }
        )
      }

      // Update template with provider response
      const [updatedTemplate] = await sql`
        UPDATE "WhatsAppTemplate"
        SET
          "providerTemplateId" = ${result.providerTemplateId || null},
          "providerStatus" = 'pending',
          "submittedAt" = NOW(),
          "updatedAt" = NOW()
        WHERE id = ${id}
        RETURNING *
      `

      // Log the action
      await sql`
        INSERT INTO "WhatsAppAuditLog" (
          id,
          "organizationId",
          "userId",
          action,
          "entityType",
          "entityId",
          details,
          "createdAt"
        ) VALUES (
          gen_random_uuid(),
          ${session.organizationId},
          ${session.userId},
          'template_submitted',
          'template',
          ${id},
          ${JSON.stringify({ templateName: template.name })}::jsonb,
          NOW()
        )
      `

      return NextResponse.json({ template: updatedTemplate })
    } catch (providerError: any) {
      console.log("[v0] Provider error submitting template:", providerError?.message || providerError)
      console.log("[v0] Provider error stack:", providerError?.stack)
      return NextResponse.json(
        { error: "Failed to submit template to provider. Please check your WhatsApp configuration." },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Failed to submit template:", error)
    return NextResponse.json({ error: "Failed to submit template" }, { status: 500 })
  }
}
