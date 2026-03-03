import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Get all sync jobs for the organization
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const status = url.searchParams.get("status")
    const sourceId = url.searchParams.get("sourceId")
    const limit = Number.parseInt(url.searchParams.get("limit") || "50")

    // Demo mode
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        jobs: [
          {
            id: "job-1",
            source_id: "src-1",
            source_name: "Salesforce Contacts",
            source_type: "SALESFORCE",
            job_type: "FULL_SYNC",
            status: "COMPLETED",
            total_records: 3500,
            processed_records: 3480,
            failed_records: 20,
            started_at: new Date(Date.now() - 3600000).toISOString(),
            completed_at: new Date(Date.now() - 3500000).toISOString(),
          },
          {
            id: "job-2",
            source_id: "src-2",
            source_name: "HubSpot CRM",
            source_type: "HUBSPOT",
            job_type: "INCREMENTAL",
            status: "RUNNING",
            total_records: 0,
            processed_records: 450,
            failed_records: 0,
            started_at: new Date(Date.now() - 120000).toISOString(),
            completed_at: null,
          },
          {
            id: "job-3",
            source_id: "src-3",
            source_name: "Academic Partners API",
            source_type: "REST_API",
            job_type: "FULL_SYNC",
            status: "FAILED",
            total_records: 890,
            processed_records: 500,
            failed_records: 390,
            error_message: "API rate limit exceeded",
            started_at: new Date(Date.now() - 86400000).toISOString(),
            completed_at: new Date(Date.now() - 86000000).toISOString(),
          },
        ],
        total: 3,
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

    let query = supabase
      .from("sync_jobs")
      .select(
        `
        *,
        external_data_sources (
          name,
          source_type
        )
      `,
        { count: "exact" },
      )
      .eq("organization_id", userData?.organization_id)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (status) {
      query = query.eq("status", status)
    }
    if (sourceId) {
      query = query.eq("source_id", sourceId)
    }

    const { data: jobs, count, error } = await query

    if (error) {
      throw error
    }

    // Format response
    const formattedJobs = (jobs || []).map((job: any) => ({
      ...job,
      source_name: job.external_data_sources?.name || "Unknown",
      source_type: job.external_data_sources?.source_type || "UNKNOWN",
    }))

    return NextResponse.json({
      jobs: formattedJobs,
      total: count || 0,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
