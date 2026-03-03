import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateNextSync } from "@/lib/messaging/external-sync"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { data: source, error } = await supabase
      .from("external_data_sources")
      .select("*")
      .eq("id", id)
      .eq("organization_id", userData.organization_id)
      .single()

    if (error || !source) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 })
    }

    // Get recent sync logs
    const { data: logs } = await supabase
      .from("external_sync_logs")
      .select("*")
      .eq("source_id", id)
      .order("created_at", { ascending: false })
      .limit(10)

    return NextResponse.json({ source, logs: logs || [] })
  } catch (error) {
    console.error("Fetch source error:", error)
    return NextResponse.json({ error: "Failed to fetch source" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const body = await request.json()
    const updates: any = {
      updated_at: new Date().toISOString(),
    }

    if (body.name) updates.name = body.name
    if (body.connectionConfig) updates.connection_config = body.connectionConfig
    if (body.fieldMappings) updates.field_mappings = body.fieldMappings
    if (body.syncInterval) {
      updates.sync_interval = body.syncInterval
      updates.next_sync_at = calculateNextSync(body.syncInterval).toISOString()
    }
    if (body.status) updates.status = body.status

    const { data: source, error } = await supabase
      .from("external_data_sources")
      .update(updates)
      .eq("id", id)
      .eq("organization_id", userData.organization_id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ source })
  } catch (error) {
    console.error("Update source error:", error)
    return NextResponse.json({ error: "Failed to update source" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const { error } = await supabase
      .from("external_data_sources")
      .delete()
      .eq("id", id)
      .eq("organization_id", userData.organization_id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete source error:", error)
    return NextResponse.json({ error: "Failed to delete source" }, { status: 500 })
  }
}
