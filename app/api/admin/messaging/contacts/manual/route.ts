import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { v4 as uuidv4 } from "uuid"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest) {
  try {
    let sessionData
    try {
      sessionData = await getSessionAndTenant(request)
      // Note: sessionData.session IS the user (SessionUser type from getSession())
      console.log(
        "[v0] Manual contact API - sessionData:",
        JSON.stringify({
          userId: sessionData.session?.id,
          userRole: sessionData.session?.role,
          organizationId: sessionData.organizationId,
        }),
      )
    } catch (error) {
      console.log("[v0] Manual contact API - Auth error:", error)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // sessionData.session IS the user object directly (not session.user)
    const user = sessionData.session
    if (!user) {
      return NextResponse.json({ error: "Unauthorized - No user in session" }, { status: 401 })
    }

    const allowedRoles = ["ADMIN", "SUPERADMIN"]
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    const sessionOrgId = sessionData.organizationId
    if (!sessionOrgId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 })
    }

    // Validate sessionOrgId is a valid UUID format upfront
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionOrgId)
    if (!isValidUUID) {
      console.log("[v0] Manual contact API - Invalid org UUID format:", sessionOrgId)
      return NextResponse.json({ error: "Invalid organization ID format" }, { status: 400 })
    }
    console.log("[v0] Manual contact API - Using org UUID:", sessionOrgId)

    const body = await request.json()
    const { firstName, lastName, email, phone, countryCode, company, userType, department, country, city } = body
    console.log("[v0] Manual contact API - Request body:", JSON.stringify({ firstName, lastName, email, countryCode }))

    // Validate required fields
    if (!email || !firstName) {
      return NextResponse.json({ error: "First name and email are required" }, { status: 400 })
    }

    // Check if contact already exists (synced_contacts.organizationId is uuid type)
    const existing = await sql`
      SELECT id FROM synced_contacts 
      WHERE "organizationId" = ${sessionOrgId}::uuid AND LOWER(email) = LOWER(${email})
      LIMIT 1
    `

    if (existing.length > 0) {
      return NextResponse.json({ error: "A contact with this email already exists" }, { status: 409 })
    }

    // external_data_sources.organizationId is TEXT type, so use sessionOrgId directly
    let manualSourceId = null
    console.log("[v0] Manual contact API - Looking for Manual Entry source with orgId:", sessionOrgId)
    const existingSource = await sql`
      SELECT id FROM external_data_sources 
      WHERE "organizationId" = ${sessionOrgId} AND name = 'Manual Entry'
      LIMIT 1
    `
    console.log("[v0] Manual contact API - existingSource result:", JSON.stringify(existingSource))

    if (existingSource.length > 0) {
      manualSourceId = existingSource[0].id
      console.log("[v0] Manual contact API - Found existing Manual Entry source:", manualSourceId)
    } else {
      console.log("[v0] Manual contact API - Creating new Manual Entry source")
      // external_data_sources.id is TEXT type, so generate a text-based ID
      const sourceId = `manual_${sessionOrgId}_${Date.now()}`
      try {
        const emptyConfig = JSON.stringify({})
        const newSource = await sql`
          INSERT INTO external_data_sources (
            id, "organizationId", name, type, "connectionConfig", "authType", "createdAt", "updatedAt"
          ) VALUES (
            ${sourceId}, ${sessionOrgId}, 'Manual Entry', 'manual', ${emptyConfig}::jsonb, 'none', NOW(), NOW()
          )
          RETURNING id
        `
        manualSourceId = newSource[0].id
        console.log("[v0] Manual contact API - Created Manual Entry source:", manualSourceId)
      } catch (sourceError) {
        console.error("[v0] Manual contact API - Error creating source:", sourceError)
        throw sourceError
      }
    }

    const customFields = {
      user_type: userType || null,
      department: department || null,
      country: country || null,
      city: city || null,
      added_by: user.email,
      added_at: new Date().toISOString(),
    }

    console.log("[v0] Manual contact API - Inserting contact with orgId:", sessionOrgId)
    
    // The synced_contacts table has id and organizationId as uuid type
    // Use sessionOrgId directly since we validated it as a proper UUID above
    // Parse countryCode: strip "+" prefix for DB storage (DB stores "91", not "+91")
    const rawCountryCode = countryCode ? countryCode.replace(/^\+/, "") : null

    const result = await sql`
      INSERT INTO synced_contacts (
        id,
        "organizationId",
        "dataSourceId",
        email,
        "firstName",
        "lastName",
        phone,
        "countryCode",
        company,
        "jobTitle",
        "customFields",
        status,
        "createdAt",
        "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        ${sessionOrgId}::uuid,
        ${manualSourceId},
        ${email},
        ${firstName},
        ${lastName || null},
        ${phone || null},
        ${rawCountryCode},
        ${company || null},
        ${userType || null},
        ${JSON.stringify(customFields)}::jsonb,
        'active',
        NOW(),
        NOW()
      )
      RETURNING id
    `
    console.log("[v0] Manual contact API - Contact inserted:", result[0].id)

    // Log the action for audit (using audit_logs table which exists in the schema)
    // audit_logs.id is TEXT type, so use a text-based ID
    try {
      const auditId = `audit_contact_${Date.now()}_${Math.random().toString(36).substring(7)}`
      await sql`
        INSERT INTO audit_logs (
          id, user_id, user_email, action, resource_type, resource_id, 
          organization_id, created_at
        ) VALUES (
          ${auditId},
          ${user.id},
          ${user.email},
          'CREATE_CONTACT',
          'CONTACT',
          ${result[0].id}::text,
          ${sessionOrgId},
          NOW()
        )
      `
    } catch (auditError) {
      // Audit logging is non-critical, don't fail the request
      console.log("[v0] Manual contact API - Audit log skipped:", auditError)
    }

    return NextResponse.json({
      success: true,
      message: "Contact added successfully",
      contactId: result[0].id,
    })
  } catch (error) {
    console.error("[v0] Manual contact API - Error:", error)
    return NextResponse.json(
      { error: "Failed to add contact", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
