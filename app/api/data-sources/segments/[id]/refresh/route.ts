import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { updateSegmentCount, computeSegmentMemberships } from "@/lib/sync/segment-query-engine"

// Refresh segment contact count
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // Check demo mode
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return NextResponse.json({
        success: true,
        segmentId: id,
        count: Math.floor(Math.random() * 5000) + 500,
        computedAt: new Date().toISOString(),
      })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: userData } = await supabase.from("users").select("organization_id, role").eq("id", user.id).single()

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Verify segment belongs to user's organization
    const { data: segment, error: segmentError } = await supabase
      .from("data_source_segments")
      .select("id, organization_id")
      .eq("id", id)
      .single()

    if (segmentError || !segment) {
      return NextResponse.json({ error: "Segment not found" }, { status: 404 })
    }

    if (segment.organization_id !== userData.organization_id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Check if we should compute memberships (full refresh) or just count
    const { computeMemberships } = await request.json().catch(() => ({ computeMemberships: false }))

    let count: number

    if (computeMemberships) {
      // Full refresh - compute memberships cache
      count = await computeSegmentMemberships(id, userData.organization_id)
    } else {
      // Quick refresh - just update count
      count = await updateSegmentCount(id)
    }

    return NextResponse.json({
      success: true,
      segmentId: id,
      count,
      computedAt: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error("[Segment Refresh] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to refresh segment" }, { status: 500 })
  }
}
