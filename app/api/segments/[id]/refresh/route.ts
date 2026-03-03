import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { updateSegmentCount, computeSegmentMemberships } from "@/lib/sync/segment-query-engine"

// Refresh segment contact count and optionally compute memberships
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: segmentId } = await params
    const body = await request.json().catch(() => ({}))
    const computeMemberships = body.computeMemberships === true

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // Return mock data for demo
      return NextResponse.json({
        success: true,
        segmentId,
        contactCount: Math.floor(Math.random() * 1000) + 100,
        message: "Segment refreshed successfully",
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

    if (!userData || !["SUPER_ADMIN", "ORG_ADMIN", "ADMIN"].includes(userData.role)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Get segment details
    const { data: segment, error: segmentError } = await supabase
      .from("data_source_segments")
      .select("id, organization_id")
      .eq("id", segmentId)
      .single()

    if (segmentError || !segment) {
      return NextResponse.json({ error: "Segment not found" }, { status: 404 })
    }

    // Verify organization access
    if (segment.organization_id !== userData.organization_id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    let contactCount: number

    if (computeMemberships) {
      // Full membership computation
      contactCount = await computeSegmentMemberships(segmentId, userData.organization_id)
    } else {
      // Just update count
      contactCount = await updateSegmentCount(segmentId)
    }

    return NextResponse.json({
      success: true,
      segmentId,
      contactCount,
      message: computeMemberships
        ? "Segment memberships computed successfully"
        : "Segment count refreshed successfully",
    })
  } catch (error: any) {
    console.error("Segment refresh error:", error)
    return NextResponse.json({ error: error.message || "Failed to refresh segment" }, { status: 500 })
  }
}
