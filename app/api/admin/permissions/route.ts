import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session"
import { sql } from "@/lib/db"

// GET - Fetch permissions for current user
export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role") || session.role

    // For SALES_TEAM, fetch actual permissions from database
    if (role === "SALES_TEAM") {
      const users = await sql`
        SELECT 
          "hasMessagingAccess",
          "hasNewsletterAccess",
          "hasWhatsAppAccess",
          "hasBroadcastAccess"
        FROM "User"
        WHERE id = ${session.id}
      `
      
      const user = users[0]
      
      const permissions: Record<string, boolean> = {
        messaging_access: user?.hasMessagingAccess ?? false,
        newsletter_access: user?.hasNewsletterAccess ?? false,
        whatsapp_access: user?.hasWhatsAppAccess ?? false,
        broadcast_access: user?.hasBroadcastAccess ?? false,
        newsletter_view_campaigns: user?.hasNewsletterAccess ?? false,
        newsletter_create_campaigns: user?.hasNewsletterAccess ?? false,
        newsletter_send_campaigns: user?.hasNewsletterAccess ?? false,
        newsletter_view_reports: user?.hasNewsletterAccess ?? false,
        newsletter_manage_templates: false,
        newsletter_manage_settings: false,
        newsletter_delete_campaigns: false,
        newsletter_modify_api_keys: false,
        contacts_reveal_data: false,
        contacts_delete: false,
        contacts_export: false,
        messaging_view_analytics: false,
        messaging_view_audit_logs: false,
      }

      return NextResponse.json({ permissions })
    }

    // For ADMIN, grant all permissions
    const permissions: Record<string, boolean> = {
      messaging_access: true,
      newsletter_access: true,
      whatsapp_access: true,
      broadcast_access: true,
      newsletter_view_campaigns: true,
      newsletter_create_campaigns: true,
      newsletter_send_campaigns: true,
      newsletter_view_reports: true,
      newsletter_manage_templates: true,
      newsletter_manage_settings: role === "ADMIN",
      newsletter_delete_campaigns: role === "ADMIN",
      newsletter_modify_api_keys: role === "ADMIN",
      contacts_reveal_data: false,
      contacts_delete: false,
      contacts_export: false,
      messaging_view_analytics: role === "ADMIN",
      messaging_view_audit_logs: role === "ADMIN",
    }

    return NextResponse.json({ permissions })
  } catch (error) {
    console.error("Error fetching permissions:", error)
    return NextResponse.json({ error: "Failed to fetch permissions" }, { status: 500 })
  }
}

// POST - Update permissions for a role
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { role, permissions } = body

    if (!role || !permissions) {
      return NextResponse.json({ error: "Role and permissions are required" }, { status: 400 })
    }

    // TODO: Save to database
    // For now, just return success
    console.log(`Saving permissions for ${role}:`, permissions)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving permissions:", error)
    return NextResponse.json({ error: "Failed to save permissions" }, { status: 500 })
  }
}
