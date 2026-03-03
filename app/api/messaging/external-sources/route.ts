import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateNextSync } from "@/lib/messaging/external-sync"

export async function GET(request: NextRequest) {
  try {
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

    const { data: sources, error } = await supabase
      .from("external_data_sources")
      .select("*")
      .eq("organization_id", userData.organization_id)
      .order("created_at", { ascending: false })

    if (error) throw error

    return NextResponse.json({ sources: sources || [] })
  } catch (error) {
    console.error("Fetch sources error:", error)
    return NextResponse.json({ error: "Failed to fetch sources" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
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
    const { name, sourceType, connectionConfig, fieldMappings, syncInterval } = body

    if (!name || !sourceType) {
      return NextResponse.json({ error: "Name and source type are required" }, { status: 400 })
    }

    const nextSync = calculateNextSync(syncInterval || "1h")

    const { data: source, error } = await supabase
      .from("external_data_sources")
      .insert({
        organization_id: userData.organization_id,
        name,
        source_type: sourceType,
        connection_config: connectionConfig || {},
        field_mappings: fieldMappings || {},
        sync_interval: syncInterval || "1h",
        next_sync_at: nextSync.toISOString(),
        status: "INACTIVE",
        created_by: user.id,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ source })
  } catch (error) {
    console.error("Create source error:", error)
    return NextResponse.json({ error: "Failed to create source" }, { status: 500 })
  }
}
