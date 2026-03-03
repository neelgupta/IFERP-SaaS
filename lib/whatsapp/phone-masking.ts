import crypto from "crypto"

/**
 * Phone Number Masking Service
 * 
 * This service provides secure phone number masking for WhatsApp integration.
 * Sales team members see masked numbers while the system uses real numbers
 * for API calls. All unmask operations are logged for audit purposes.
 */

// Secret key for hashing - should be set in environment
const MASKING_SECRET = process.env.PHONE_MASKING_SECRET || "whatsapp-masking-secret-key"

/**
 * Generate a consistent hash for a phone number
 * This hash is used to uniquely identify contacts without exposing the real number
 */
export function hashPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  return crypto
    .createHmac("sha256", MASKING_SECRET)
    .update(normalized)
    .digest("hex")
}

/**
 * Normalize phone number to a consistent format
 * Removes spaces, dashes, and ensures country code format
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  // Remove all non-digit characters except leading +
  let normalized = phoneNumber.replace(/[^\d+]/g, "")
  
  // Ensure it starts with + for international format
  if (!normalized.startsWith("+")) {
    // Assume Indian number if 10 digits
    if (normalized.length === 10) {
      normalized = "+91" + normalized
    } else if (normalized.startsWith("91") && normalized.length === 12) {
      normalized = "+" + normalized
    } else {
      normalized = "+" + normalized
    }
  }
  
  return normalized
}

/**
 * Generate a masked version of the phone number for display
 * Format: +91 ****1234 (shows country code and last 4 digits)
 */
export function maskPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  
  // Extract country code (assumes 1-3 digit country code after +)
  const countryCodeMatch = normalized.match(/^\+(\d{1,3})/)
  if (!countryCodeMatch) {
    return "****" + normalized.slice(-4)
  }
  
  const countryCode = countryCodeMatch[1]
  const nationalNumber = normalized.slice(countryCode.length + 1)
  
  // Show country code and last 4 digits, mask the rest
  const maskedMiddle = "*".repeat(Math.max(0, nationalNumber.length - 4))
  const lastFour = nationalNumber.slice(-4)
  
  return `+${countryCode} ${maskedMiddle}${lastFour}`
}

/**
 * Create a contact record with masked phone number
 */
export interface MaskedContactData {
  realPhoneNumber: string
  maskedPhoneNumber: string
  phoneNumberHash: string
}

export function createMaskedContact(phoneNumber: string): MaskedContactData {
  const normalized = normalizePhoneNumber(phoneNumber)
  return {
    realPhoneNumber: normalized,
    maskedPhoneNumber: maskPhoneNumber(normalized),
    phoneNumberHash: hashPhoneNumber(normalized),
  }
}

/**
 * Validate phone number format
 */
export function isValidPhoneNumber(phoneNumber: string): boolean {
  const normalized = normalizePhoneNumber(phoneNumber)
  // Valid international phone number: + followed by 10-15 digits
  return /^\+\d{10,15}$/.test(normalized)
}

/**
 * Check if a phone number is Indian
 */
export function isIndianPhoneNumber(phoneNumber: string): boolean {
  const normalized = normalizePhoneNumber(phoneNumber)
  return normalized.startsWith("+91")
}

/**
 * Format phone number for display (without masking, for admin use only)
 */
export function formatPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber)
  
  // Format Indian numbers: +91 98765 43210
  if (normalized.startsWith("+91") && normalized.length === 13) {
    return `+91 ${normalized.slice(3, 8)} ${normalized.slice(8)}`
  }
  
  // Format US numbers: +1 (555) 123-4567
  if (normalized.startsWith("+1") && normalized.length === 12) {
    return `+1 (${normalized.slice(2, 5)}) ${normalized.slice(5, 8)}-${normalized.slice(8)}`
  }
  
  // Default: add space after country code
  const countryCodeMatch = normalized.match(/^\+(\d{1,3})/)
  if (countryCodeMatch) {
    const countryCode = countryCodeMatch[1]
    return `+${countryCode} ${normalized.slice(countryCode.length + 1)}`
  }
  
  return normalized
}

/**
 * Audit log entry for phone number access
 */
export interface PhoneAccessAuditEntry {
  userId: string
  organizationId: string
  contactId: string
  action: "view_masked" | "unmask" | "send_message"
  ipAddress?: string
  userAgent?: string
  timestamp: Date
}

/**
 * Create audit log entry data for phone number access
 * This should be saved to WhatsAppAuditLog table
 */
export function createPhoneAccessAudit(
  userId: string,
  organizationId: string,
  contactId: string,
  action: PhoneAccessAuditEntry["action"],
  ipAddress?: string,
  userAgent?: string
): PhoneAccessAuditEntry {
  return {
    userId,
    organizationId,
    contactId,
    action,
    ipAddress,
    userAgent,
    timestamp: new Date(),
  }
}
