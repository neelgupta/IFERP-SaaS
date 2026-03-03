// Phone Number Masking Service
// Provides secure masking of phone numbers for sales team privacy

import crypto from 'crypto'

const MASKING_SECRET = process.env.WHATSAPP_MASKING_SECRET || 'default-masking-secret-change-in-production'

/**
 * Generate a hash of the phone number for lookup purposes
 * This is a one-way hash that cannot be reversed
 */
export function hashPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  return crypto
    .createHmac('sha256', MASKING_SECRET)
    .update(normalized)
    .digest('hex')
}

/**
 * Normalize phone number to a consistent format
 * Removes spaces, dashes, and ensures it starts with country code
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  // Remove all non-digit characters except leading +
  let normalized = phoneNumber.replace(/[^\d+]/g, '')
  
  // Ensure it starts with +
  if (!normalized.startsWith('+')) {
    // Assume Indian number if 10 digits
    if (normalized.length === 10) {
      normalized = '+91' + normalized
    } else if (!normalized.startsWith('91') && normalized.length === 12) {
      normalized = '+' + normalized
    } else {
      normalized = '+' + normalized
    }
  }
  
  return normalized
}

/**
 * Create a masked version of the phone number for display
 * Shows first few digits (country code) and last 4 digits
 * Example: +91 ****1234
 */
export function maskPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  
  if (normalized.length < 8) {
    return '****' + normalized.slice(-2)
  }
  
  // Get country code (assume +XX or +XXX format)
  let countryCodeEnd = 3 // Default for +91
  if (normalized.startsWith('+1')) {
    countryCodeEnd = 2 // US/Canada
  } else if (normalized.length > 13) {
    countryCodeEnd = 4 // Longer country codes
  }
  
  const countryCode = normalized.slice(0, countryCodeEnd)
  const lastFour = normalized.slice(-4)
  const maskedMiddle = '****'
  
  return `${countryCode} ${maskedMiddle}${lastFour}`
}

/**
 * Generate a unique masked identifier for a contact
 * This is used internally and is reversible with the secret
 */
export function generateMaskedId(phoneNumber: string, organizationId: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  const data = `${organizationId}:${normalized}`
  
  const cipher = crypto.createCipheriv(
    'aes-256-cbc',
    crypto.scryptSync(MASKING_SECRET, 'salt', 32),
    Buffer.alloc(16, 0)
  )
  
  let encrypted = cipher.update(data, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  return encrypted
}

/**
 * Decrypt a masked ID to get the original phone number
 * This should only be called server-side when actually sending messages
 */
export function unmaskPhoneNumber(maskedId: string, organizationId: string): string | null {
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      crypto.scryptSync(MASKING_SECRET, 'salt', 32),
      Buffer.alloc(16, 0)
    )
    
    let decrypted = decipher.update(maskedId, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    const [orgId, phoneNumber] = decrypted.split(':')
    
    // Verify organization ID matches
    if (orgId !== organizationId) {
      return null
    }
    
    return phoneNumber
  } catch (error) {
    return null
  }
}

/**
 * Create a contact with masked phone number
 * Returns both the display mask and the lookup hash
 */
export function createMaskedContact(phoneNumber: string, organizationId: string): {
  maskedPhoneNumber: string
  phoneNumberHash: string
  normalizedNumber: string
} {
  const normalizedNumber = normalizePhoneNumber(phoneNumber)
  
  return {
    maskedPhoneNumber: maskPhoneNumber(phoneNumber),
    phoneNumberHash: hashPhoneNumber(phoneNumber),
    normalizedNumber,
  }
}

/**
 * Log an unmask event for audit purposes
 */
export async function logUnmaskEvent(
  sql: any,
  organizationId: string,
  userId: string,
  contactId: string,
  reason: string
): Promise<void> {
  await sql`
    INSERT INTO "WhatsAppAuditLog" (
      id,
      "organizationId",
      "userId",
      action,
      "entityType",
      "entityId",
      details,
      "createdAt"
    ) VALUES (
      gen_random_uuid()::text,
      ${organizationId},
      ${userId},
      'UNMASK_NUMBER',
      'contact',
      ${contactId},
      ${JSON.stringify({ reason })}::jsonb,
      NOW()
    )
  `
}
