import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"

const DEMO_MODE = process.env.DEMO_MODE === "true"

// Default storage config
const defaultConfig = {
  provider: "local",
  accessKey: "",
  secretKey: "",
  region: "us-east-1",
  bucket: "",
  endpoint: "",
  accountId: "",
  maxFileSize: 50,
  allowedFileTypes: ["pdf", "doc", "docx", "jpg", "jpeg", "png", "zip"],
  publicAccess: false,
  cdnUrl: "",
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({ config: defaultConfig })
    }

    const supabase = await createClient()
    const organizationId = session.organizationId || "demo-org"

    const { data, error } = await supabase
      .from("storage_config")
      .select("*")
      .eq("organization_id", organizationId)
      .maybeSingle()

    if (error) {
      // Handle mock client or missing table gracefully
      if (error.code === "NOT_CONFIGURED" || error.code === "42P01") {
        return NextResponse.json({ config: defaultConfig })
      }
      console.error("[v0] Error fetching storage settings:", error)
      return NextResponse.json({ config: defaultConfig })
    }

    // Return data mapped to frontend format, or default if no config exists
    if (!data) {
      return NextResponse.json({ config: defaultConfig })
    }

    return NextResponse.json({
      config: {
        provider: data.provider || "local",
        accessKey: data.access_key || "",
        secretKey: data.secret_key || "",
        region: data.region || "us-east-1",
        bucket: data.bucket || "",
        endpoint: data.endpoint || "",
        accountId: data.account_id || "",
        maxFileSize: data.max_file_size || 50,
        allowedFileTypes: data.allowed_file_types || ["pdf", "doc", "docx", "jpg", "jpeg", "png", "zip"],
        publicAccess: data.public_access || false,
        cdnUrl: data.cdn_url || "",
      },
    })
  } catch (error) {
    console.error("[v0] Error in storage settings GET:", error)
    return NextResponse.json({ config: defaultConfig })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { config } = body

    if (!config) {
      return NextResponse.json({ error: "Missing config" }, { status: 400 })
    }

    if (DEMO_MODE || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({
        message: "Settings saved (demo mode)",
        config,
      })
    }

    const supabase = await createClient()
    const organizationId = session.organizationId || "demo-org"

    const { error } = await supabase.from("storage_config").upsert(
      {
        organization_id: organizationId,
        provider: config.provider || "local",
        access_key: config.accessKey || null,
        secret_key: config.secretKey || null,
        bucket: config.bucket || null,
        region: config.region || null,
        endpoint: config.endpoint || null,
        account_id: config.accountId || null,
        cdn_url: config.cdnUrl || null,
        max_file_size: config.maxFileSize || 50,
        allowed_file_types: config.allowedFileTypes || ["pdf", "doc", "docx", "jpg", "jpeg", "png", "zip"],
        public_access: config.publicAccess || false,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "organization_id",
      },
    )

    if (error) {
      // Handle mock client gracefully
      if (error.code === "NOT_CONFIGURED") {
        return NextResponse.json({
          message: "Settings saved (demo mode)",
          config,
        })
      }
      console.error("[v0] Error saving storage settings:", error)
      return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
    }

    return NextResponse.json({
      message: "Settings saved successfully",
      config,
    })
  } catch (error) {
    console.error("[v0] Error in storage settings PUT:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
