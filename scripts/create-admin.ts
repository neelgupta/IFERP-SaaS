/**
 * Create Super Admin User
 *
 * This script creates a super admin user for the IFERP Platform.
 * Run this script to set up the initial admin account.
 */

import { neon } from "@neondatabase/serverless"
import bcrypt from "bcryptjs"

const sql = neon(process.env.DATABASE_URL!)

async function createSuperAdmin() {
  console.log("\n===========================================")
  console.log("IFERP Platform - Create Super Admin")
  console.log("===========================================\n")

  try {
    const superAdminOrgId = process.env.SUPER_ADMIN_ORG_ID || "org_superadmin"

    // Check if organization exists
    const existingOrg = await sql`
      SELECT id, name, subdomain, "brandName" 
      FROM "Organization" 
      WHERE id = ${superAdminOrgId}
    `

    let organization = existingOrg[0]

    if (!organization) {
      console.log("Creating Super Admin Organization...")

      const newOrg = await sql`
        INSERT INTO "Organization" (
          id, name, slug, subdomain, "brandName", "supportEmail", "contactEmail",
          plan, status, "maxConferences", "maxUsers", "maxSubmissions", "subscribedModules",
          "createdAt", "updatedAt"
        ) VALUES (
          ${superAdminOrgId},
          'IFERP Platform',
          'iferp-platform',
          ${process.env.SUPER_ADMIN_SUBDOMAIN || "admin"},
          'IFERP Platform',
          'support@iferp.com',
          'contact@iferp.com',
          'ENTERPRISE',
          'ACTIVE',
          -1,
          -1,
          -1,
          ARRAY['module-cms', 'module-campus-partner'],
          NOW(),
          NOW()
        )
        RETURNING id, name, subdomain, "brandName"
      `

      organization = newOrg[0]
      console.log("✓ Super Admin Organization created\n")
    } else {
      console.log("✓ Super Admin Organization exists\n")
    }

    // Admin details - hardcoded for script execution
    const email = "admin@iferp.com"
    const password = "Admin@123456"
    const firstName = "Super"
    const lastName = "Admin"

    // Check if user exists
    const existingUser = await sql`
      SELECT id FROM "User" 
      WHERE "organizationId" = ${organization.id} AND email = ${email}
    `

    if (existingUser.length > 0) {
      console.log("✓ Admin user already exists")
      return
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create admin user
    const newUser = await sql`
      INSERT INTO "User" (
        id, "organizationId", email, "passwordHash", "firstName", "lastName",
        role, "isEmailVerified", "isProfileComplete", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        ${organization.id},
        ${email},
        ${passwordHash},
        ${firstName},
        ${lastName},
        'ADMIN',
        true,
        true,
        NOW(),
        NOW()
      )
      RETURNING id
    `

    // Create admin profile
    await sql`
      INSERT INTO "AdminProfile" (
        id, "userId", "permissionsLevel", "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        ${newUser[0].id},
        'full',
        NOW(),
        NOW()
      )
    `

    console.log("\n✓ Super Admin user created successfully!")
    console.log("\nLogin credentials:")
    console.log(`  Email: ${email}`)
    console.log(`  Password: ${password}`)
    console.log(`  Role: ADMIN`)
    console.log(`  Organization: ${organization.brandName}`)
    console.log(`  Subdomain: ${organization.subdomain}`)
    console.log("\n===========================================\n")
  } catch (error) {
    console.error("\n✗ Error:", error)
    throw error
  }
}

createSuperAdmin()
