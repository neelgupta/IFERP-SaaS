import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Mock contacts for demo mode
const mockContacts = [
  {
    id: "1",
    email: "john.doe@example.com",
    name: "John Doe",
    company: "Acme Inc",
    country: "USA",
    status: "ACTIVE",
    source_type: "MANUAL",
  },
  {
    id: "2",
    email: "jane.smith@techcorp.com",
    name: "Jane Smith",
    company: "Tech Corp",
    country: "UK",
    status: "ACTIVE",
    source_type: "REST_API",
  },
  {
    id: "3",
    email: "bob.wilson@university.edu",
    name: "Bob Wilson",
    company: "State University",
    country: "India",
    status: "ACTIVE",
    source_type: "CONFERENCE",
  },
  {
    id: "4",
    email: "alice.chen@research.org",
    name: "Alice Chen",
    company: "Research Institute",
    country: "China",
    status: "ACTIVE",
    source_type: "CSV",
  },
  {
    id: "5",
    email: "mike.johnson@startup.io",
    name: "Mike Johnson",
    company: "Startup Inc",
    country: "USA",
    status: "ACTIVE",
    source_type: "WEBHOOK",
  },
]

// Get all synced contacts for the organization
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Number.parseInt(searchParams.get("limit") || "100")
    const offset = Number.parseInt(searchParams.get("offset") || "0")
    const status = searchParams.get("status") || "ACTIVE"
    const sourceId = searchParams.get("sourceId")
    const search = searchParams.get("search")

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // Return mock data for demo
      let filtered = mockContacts.filter((c) => c.status === status)
      if (search) {
        const searchLower = search.toLowerCase()
        filtered = filtered.filter(
          (c) =>
            c.email.toLowerCase().includes(searchLower) ||
            c.name.toLowerCase().includes(searchLower) ||
            c.company?.toLowerCase().includes(searchLower),
        )
      }

      return NextResponse.json({
        contacts: filtered.slice(offset, offset + limit),
        total: filtered.length,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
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

    // Build query
    let query = supabase
      .from("synced_contacts")
      .select("*", { count: "exact" })
      .eq("organization_id", userData.organization_id)
      .eq("status", status)
      .order("created_at", { ascending: false })

    if (sourceId) {
      query = query.eq("source_id", sourceId)
    }

    if (search) {
      query = query.or(`email.ilike.%${search}%,name.ilike.%${search}%,company.ilike.%${search}%`)
    }

    query = query.range(offset, offset + limit - 1)

    const { data: contacts, count, error } = await query

    if (error) {
      console.error("Contacts query error:", error)
      throw error
    }

    return NextResponse.json({
      contacts: contacts || [],
      total: count || 0,
      page: Math.floor(offset / limit) + 1,
      pageSize: limit,
      totalPages: Math.ceil((count || 0) / limit),
    })
  } catch (error: any) {
    console.error("[Contacts] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch contacts" }, { status: 500 })
  }
}

// Create a new contact manually
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      email,
      name,
      first_name,
      last_name,
      phone,
      company,
      job_title,
      department,
      city,
      state,
      country,
      postal_code,
      tags,
      custom_fields,
    } = body

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 })
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // Return mock response for demo
      return NextResponse.json({
        success: true,
        contact: {
          id: `mock-${Date.now()}`,
          email: email.toLowerCase(),
          name,
          status: "ACTIVE",
          source_type: "MANUAL",
          created_at: new Date().toISOString(),
        },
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

    // Check for existing contact
    const { data: existing } = await supabase
      .from("synced_contacts")
      .select("id")
      .eq("organization_id", userData.organization_id)
      .eq("email", email.toLowerCase())
      .single()

    if (existing) {
      return NextResponse.json({ error: "Contact with this email already exists" }, { status: 409 })
    }

    // Create contact
    const { data: contact, error } = await supabase
      .from("synced_contacts")
      .insert({
        organization_id: userData.organization_id,
        source_type: "MANUAL",
        email: email.toLowerCase(),
        name,
        first_name,
        last_name,
        phone,
        company,
        job_title,
        department,
        city,
        state,
        country,
        postal_code,
        tags: tags || [],
        custom_fields: custom_fields || {},
        status: "ACTIVE",
        subscribed_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true, contact })
  } catch (error: any) {
    console.error("[Contacts] Create error:", error)
    return NextResponse.json({ error: error.message || "Failed to create contact" }, { status: 500 })
  }
}
