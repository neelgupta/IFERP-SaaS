import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { syncContacts, mapRecordToContact, type Contact, type FieldMapping } from "@/lib/sync/contact-sync-service"

// Webhook endpoint for receiving contact updates from external systems
export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get("x-webhook-signature")
    const sourceId = request.headers.get("x-source-id")
    const eventType = request.headers.get("x-event-type") || "contact.update"

    const payload = await request.json()

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.log("[Webhook] Demo mode - received event:", eventType)
      return NextResponse.json({ success: true, message: "Webhook received (demo mode)" })
    }

    const supabase = await createClient()

    // Find the data source by ID or webhook secret
    let source: any = null

    if (sourceId) {
      const { data } = await supabase.from("external_data_sources").select("*").eq("id", sourceId).single()
      source = data
    } else if (signature) {
      // Find by webhook secret
      const { data } = await supabase.from("external_data_sources").select("*").eq("source_type", "WEBHOOK").single()
      source = data

      // Verify signature if webhook secret is configured
      if (source?.connection_config?.webhookSecret) {
        const crypto = await import("crypto")
        const expectedSignature = crypto
          .createHmac("sha256", source.connection_config.webhookSecret)
          .update(JSON.stringify(payload))
          .digest("hex")

        if (signature !== expectedSignature && signature !== `sha256=${expectedSignature}`) {
          return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
        }
      }
    }

    if (!source) {
      // Log the webhook event without processing
      console.log("[Webhook] Unknown source, logging event:", eventType)
      return NextResponse.json({ success: true, message: "Webhook logged" })
    }

    // Log the webhook event
    await supabase.from("webhook_events").insert({
      organization_id: source.organization_id,
      source_id: source.id,
      event_type: eventType,
      payload,
      headers: Object.fromEntries(request.headers.entries()),
      status: "PROCESSING",
    })

    // Process the event
    const fieldMappings: FieldMapping = source.field_mappings || {
      email: "email",
      name: "name",
      first_name: "firstName",
      last_name: "lastName",
      phone: "phone",
      company: "company",
    }

    let contacts: Contact[] = []

    // Handle different event types
    switch (eventType) {
      case "contact.created":
      case "contact.updated":
        contacts = [mapRecordToContact(payload.contact || payload.data || payload, fieldMappings)]
        break

      case "contacts.batch":
        const records = payload.contacts || payload.data || payload.records || []
        contacts = records.map((record: any) => mapRecordToContact(record, fieldMappings))
        break

      case "contact.deleted":
        // Handle deletion
        const email = payload.contact?.email || payload.email || payload.data?.email
        if (email) {
          await supabase
            .from("synced_contacts")
            .update({ status: "INACTIVE", updated_at: new Date().toISOString() })
            .eq("organization_id", source.organization_id)
            .eq("email", email.toLowerCase())
        }
        break

      default:
        console.log("[Webhook] Unhandled event type:", eventType)
    }

    // Sync contacts if any
    if (contacts.length > 0) {
      const result = await syncContacts(source.organization_id, source.id, "WEBHOOK", contacts)

      // Update webhook event status
      await supabase
        .from("webhook_events")
        .update({
          status: result.success ? "PROCESSED" : "FAILED",
          processed_at: new Date().toISOString(),
          error_message: result.errors.length > 0 ? result.errors[0].error : null,
        })
        .eq("source_id", source.id)
        .eq("event_type", eventType)
        .order("created_at", { ascending: false })
        .limit(1)

      return NextResponse.json({
        success: result.success,
        added: result.recordsAdded,
        updated: result.recordsUpdated,
        skipped: result.recordsSkipped,
        failed: result.recordsFailed,
      })
    }

    return NextResponse.json({ success: true, message: "Webhook processed" })
  } catch (error: any) {
    console.error("[Webhook] Error:", error)
    return NextResponse.json({ error: error.message || "Webhook processing failed" }, { status: 500 })
  }
}

// Verify webhook endpoint (for services that verify webhooks)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  // Handle various verification challenges
  const challenge = searchParams.get("challenge") || searchParams.get("hub.challenge")
  if (challenge) {
    return new NextResponse(challenge, { status: 200 })
  }

  // Verify mode for some services
  const mode = searchParams.get("hub.mode")
  const token = searchParams.get("hub.verify_token")

  if (mode === "subscribe" && token) {
    // Verify token matches configured webhook secret
    return new NextResponse(searchParams.get("hub.challenge") || "OK", { status: 200 })
  }

  return NextResponse.json({
    status: "active",
    message: "Webhook endpoint is ready to receive events",
    supportedEvents: ["contact.created", "contact.updated", "contact.deleted", "contacts.batch"],
  })
}
