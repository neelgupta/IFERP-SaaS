import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organizationName, subdomain, adminEmail, adminPassword, adminFirstName, adminLastName, selectedModules } =
      body

    // Validate required fields
    if (!organizationName || !subdomain || !adminEmail || !adminPassword) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!selectedModules || !Array.isArray(selectedModules) || selectedModules.length === 0) {
      return NextResponse.json({ error: "At least one module must be selected" }, { status: 400 })
    }

    // Validate subdomain format
    if (!/^[a-z0-9-]{3,}$/.test(subdomain)) {
      return NextResponse.json({ error: "Invalid subdomain format" }, { status: 400 })
    }

    // Check if subdomain is available
    const existingOrgs = await sql`
      SELECT id FROM organizations WHERE subdomain = ${subdomain} LIMIT 1
    `

    if (existingOrgs.length > 0) {
      return NextResponse.json({ error: "Subdomain already taken" }, { status: 409 })
    }

    // Check if email exists (should be unique)
    const existingUsers = await sql`
      SELECT id FROM users WHERE email = ${adminEmail} LIMIT 1
    `

    if (existingUsers.length > 0) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 10)

    // Create organization
    const orgId = crypto.randomUUID()
    await sql`
      INSERT INTO organizations (id, name, subdomain, status, created_at, updated_at)
      VALUES (${orgId}, ${organizationName}, ${subdomain}, 'ACTIVE', NOW(), NOW())
    `

    // Create admin user
    const userId = crypto.randomUUID()
    await sql`
      INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, email_verified, created_at, updated_at)
      VALUES (${userId}, ${adminEmail}, ${hashedPassword}, ${adminFirstName || "Admin"}, ${adminLastName || "User"}, 'SUPER_ADMIN', ${orgId}, true, NOW(), NOW())
    `

    // Subscribe to selected modules
    for (const moduleId of selectedModules) {
      const subId = crypto.randomUUID()
      await sql`
        INSERT INTO module_subscriptions (id, organization_id, module_id, status, activated_at, created_at)
        VALUES (${subId}, ${orgId}, ${moduleId}, 'ACTIVE', NOW(), NOW())
      `
    }

    return NextResponse.json({
      success: true,
      organizationId: orgId,
      subdomain: subdomain,
      message: "Organization created successfully",
    })
  } catch (error) {
    console.error("[v0] Tenant provisioning error:", error)
    return NextResponse.json({ error: "Failed to create organization" }, { status: 500 })
  }
}
