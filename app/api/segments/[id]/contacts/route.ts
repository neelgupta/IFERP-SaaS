import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { querySegmentContacts, updateSegmentCount } from "@/lib/sync/segment-query-engine"

// Get contacts for a specific segment
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: segmentId } = await params
    const { searchParams } = new URL(request.url)
    const limit = Number.parseInt(searchParams.get("limit") || "100")
    const offset = Number.parseInt(searchParams.get("offset") || "0")
    const refresh = searchParams.get("refresh") === "true"

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // Return mock data for demo
      return NextResponse.json({
        contacts: [
          { id: "1", email: "john@example.com", name: "John Doe", company: "Acme Inc", country: "USA" },
          { id: "2", email: "jane@example.com", name: "Jane Smith", company: "Tech Corp", country: "UK" },
          { id: "3", email: "bob@example.com", name: "Bob Wilson", company: "Data Co", country: "India" },
        ],
        total: 150,
        segmentId,
      })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id").eq("id", user.id).single()

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Get segment details
    const { data: segment, error: segmentError } = await supabase
      .from("data_source_segments")
      .select("id, name, conditions, source_id, organization_id, contact_count")
      .eq("id", segmentId)
      .single()

    if (segmentError || !segment) {
      return NextResponse.json({ error: "Segment not found" }, { status: 404 })
    }

    // Verify organization access
    if (segment.organization_id !== userData.organization_id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Optionally refresh count
    if (refresh) {
      await updateSegmentCount(segmentId)
    }

    // Query contacts
    const { contacts, total } = await querySegmentContacts(
      segment.organization_id,
      segment.conditions || [],
      segment.source_id,
      limit,
      offset,
    )

    return NextResponse.json({
      contacts,
      total,
      segmentId,
      segmentName: segment.name,
      page: Math.floor(offset / limit) + 1,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error: any) {
    console.error("Segment contacts error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch contacts" }, { status: 500 })
  }
}
