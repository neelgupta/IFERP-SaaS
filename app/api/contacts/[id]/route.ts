import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Get a single contact
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({
        contact: {
          id,
          email: "demo@example.com",
          name: "Demo Contact",
          status: "ACTIVE",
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

    const { data: contact, error } = await supabase
      .from("synced_contacts")
      .select("*")
      .eq("id", id)
      .eq("organization_id", userData.organization_id)
      .single()

    if (error || !contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    return NextResponse.json({ contact })
  } catch (error: any) {
    console.error("[Contact] Get error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch contact" }, { status: 500 })
  }
}

// Update a contact
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ success: true, contact: { id, ...body } })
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

    // Update only allowed fields
    const allowedFields = [
      "name",
      "first_name",
      "last_name",
      "phone",
      "company",
      "job_title",
      "department",
      "city",
      "state",
      "country",
      "postal_code",
      "tags",
      "custom_fields",
      "status",
    ]
    const updates: Record<string, any> = { updated_at: new Date().toISOString() }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field]
      }
    }

    const { data: contact, error } = await supabase
      .from("synced_contacts")
      .update(updates)
      .eq("id", id)
      .eq("organization_id", userData.organization_id)
      .select()
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true, contact })
  } catch (error: any) {
    console.error("[Contact] Update error:", error)
    return NextResponse.json({ error: error.message || "Failed to update contact" }, { status: 500 })
  }
}

// Delete a contact
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ success: true })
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

    const { error } = await supabase
      .from("synced_contacts")
      .delete()
      .eq("id", id)
      .eq("organization_id", userData.organization_id)

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[Contact] Delete error:", error)
    return NextResponse.json({ error: error.message || "Failed to delete contact" }, { status: 500 })
  }
}
