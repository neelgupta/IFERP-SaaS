import { sql } from "@/lib/db"
import {
  createMaskedContact,
  hashPhoneNumber,
  isValidPhoneNumber,
  maskPhoneNumber,
  normalizePhoneNumber,
} from "./phone-masking"

export interface WhatsAppContact {
  id: string
  organizationId: string
  name: string | null
  realPhoneNumber: string
  maskedPhoneNumber: string
  phoneNumberHash: string
  email: string | null
  tags: string[]
  metadata: Record<string, any>
  isOptedIn: boolean
  optedInAt: Date | null
  optedOutAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateContactInput {
  organizationId: string
  phoneNumber: string
  name?: string
  email?: string
  tags?: string[]
  metadata?: Record<string, any>
}

/**
 * Create or update a WhatsApp contact with masked phone number
 */
export async function createOrUpdateContact(
  input: CreateContactInput
): Promise<WhatsAppContact> {
  const { organizationId, phoneNumber, name, email, tags = [], metadata = {} } = input

  if (!isValidPhoneNumber(phoneNumber)) {
    throw new Error("Invalid phone number format")
  }

  const maskedData = createMaskedContact(phoneNumber)

  // Check if contact already exists
  const existing = await sql`
    SELECT * FROM "WhatsAppContact"
    WHERE "organizationId" = ${organizationId}
    AND "phoneNumberHash" = ${maskedData.phoneNumberHash}
  `

  if (existing.length > 0) {
    // Update existing contact
    const updated = await sql`
      UPDATE "WhatsAppContact"
      SET
        name = COALESCE(${name}, name),
        email = COALESCE(${email}, email),
        tags = ${JSON.stringify(tags)}::jsonb,
        metadata = metadata || ${JSON.stringify(metadata)}::jsonb,
        "updatedAt" = NOW()
      WHERE id = ${existing[0].id}
      RETURNING *
    `
    return formatContact(updated[0])
  }

  // Create new contact
  const result = await sql`
    INSERT INTO "WhatsAppContact" (
      "organizationId",
      name,
      "realPhoneNumber",
      "maskedPhoneNumber",
      "phoneNumberHash",
      email,
      tags,
      metadata,
      "isOptedIn",
      "optedInAt"
    ) VALUES (
      ${organizationId},
      ${name || null},
      ${maskedData.realPhoneNumber},
      ${maskedData.maskedPhoneNumber},
      ${maskedData.phoneNumberHash},
      ${email || null},
      ${JSON.stringify(tags)}::jsonb,
      ${JSON.stringify(metadata)}::jsonb,
      true,
      NOW()
    )
    RETURNING *
  `

  return formatContact(result[0])
}

/**
 * Get contact by ID (returns masked phone number for sales team)
 */
export async function getContactById(
  contactId: string,
  includeRealNumber: boolean = false
): Promise<WhatsAppContact | null> {
  const result = await sql`
    SELECT * FROM "WhatsAppContact" WHERE id = ${contactId}
  `

  if (result.length === 0) return null

  const contact = formatContact(result[0])
  
  // Only include real number if explicitly requested (for API calls)
  if (!includeRealNumber) {
    contact.realPhoneNumber = contact.maskedPhoneNumber
  }

  return contact
}

/**
 * Get contact by phone number hash
 */
export async function getContactByPhoneHash(
  organizationId: string,
  phoneNumberHash: string
): Promise<WhatsAppContact | null> {
  const result = await sql`
    SELECT * FROM "WhatsAppContact"
    WHERE "organizationId" = ${organizationId}
    AND "phoneNumberHash" = ${phoneNumberHash}
  `

  if (result.length === 0) return null
  return formatContact(result[0])
}

/**
 * Find contact by phone number
 */
export async function findContactByPhone(
  organizationId: string,
  phoneNumber: string
): Promise<WhatsAppContact | null> {
  const hash = hashPhoneNumber(phoneNumber)
  return getContactByPhoneHash(organizationId, hash)
}

/**
 * List contacts for organization (with masked numbers)
 */
export async function listContacts(
  organizationId: string,
  options: {
    limit?: number
    offset?: number
    search?: string
    tags?: string[]
  } = {}
): Promise<{ contacts: WhatsAppContact[]; total: number }> {
  const { limit = 50, offset = 0, search, tags } = options

  let whereClause = sql`WHERE "organizationId" = ${organizationId}`

  if (search) {
    whereClause = sql`${whereClause} AND (
      name ILIKE ${"%" + search + "%"}
      OR email ILIKE ${"%" + search + "%"}
      OR "maskedPhoneNumber" ILIKE ${"%" + search + "%"}
    )`
  }

  if (tags && tags.length > 0) {
    whereClause = sql`${whereClause} AND tags ?| ${tags}`
  }

  const [contacts, countResult] = await Promise.all([
    sql`
      SELECT * FROM "WhatsAppContact"
      ${whereClause}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*) as count FROM "WhatsAppContact"
      ${whereClause}
    `,
  ])

  return {
    contacts: contacts.map((c) => {
      const formatted = formatContact(c)
      // Always mask real number for list view
      formatted.realPhoneNumber = formatted.maskedPhoneNumber
      return formatted
    }),
    total: parseInt(countResult[0].count),
  }
}

/**
 * Update contact opt-in status
 */
export async function updateContactOptIn(
  contactId: string,
  isOptedIn: boolean
): Promise<WhatsAppContact> {
  const result = await sql`
    UPDATE "WhatsAppContact"
    SET
      "isOptedIn" = ${isOptedIn},
      ${isOptedIn ? sql`"optedInAt" = NOW(),` : sql`"optedOutAt" = NOW(),`}
      "updatedAt" = NOW()
    WHERE id = ${contactId}
    RETURNING *
  `

  if (result.length === 0) {
    throw new Error("Contact not found")
  }

  return formatContact(result[0])
}

/**
 * Bulk import contacts with automatic masking
 */
export async function bulkImportContacts(
  organizationId: string,
  contacts: Array<{
    phoneNumber: string
    name?: string
    email?: string
    tags?: string[]
  }>
): Promise<{ imported: number; skipped: number; errors: string[] }> {
  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (const contact of contacts) {
    try {
      if (!isValidPhoneNumber(contact.phoneNumber)) {
        errors.push(`Invalid phone: ${maskPhoneNumber(contact.phoneNumber)}`)
        skipped++
        continue
      }

      await createOrUpdateContact({
        organizationId,
        phoneNumber: contact.phoneNumber,
        name: contact.name,
        email: contact.email,
        tags: contact.tags,
      })
      imported++
    } catch (error) {
      errors.push(`Failed to import: ${maskPhoneNumber(contact.phoneNumber)}`)
      skipped++
    }
  }

  return { imported, skipped, errors }
}

/**
 * Get real phone number for API calls (internal use only)
 * This should only be called by the message sending service
 */
export async function getRealPhoneNumber(contactId: string): Promise<string | null> {
  const result = await sql`
    SELECT "realPhoneNumber" FROM "WhatsAppContact" WHERE id = ${contactId}
  `

  if (result.length === 0) return null
  return result[0].realPhoneNumber
}

// Helper to format database result to typed contact
function formatContact(row: any): WhatsAppContact {
  return {
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    realPhoneNumber: row.realPhoneNumber,
    maskedPhoneNumber: row.maskedPhoneNumber,
    phoneNumberHash: row.phoneNumberHash,
    email: row.email,
    tags: row.tags || [],
    metadata: row.metadata || {},
    isOptedIn: row.isOptedIn,
    optedInAt: row.optedInAt,
    optedOutAt: row.optedOutAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
