/**
 * Data Masking Utility for External Contact Data
 *
 * Contact data (email, phone) is stored encrypted and displayed masked by default.
 * Only Org Admin can reveal full data, and all reveal actions are logged for audit.
 */

/**
 * Mask email address: john.doe@company.com -> j***.d**@c******.com
 */
export function maskEmail(email: string): string {
  if (!email || !email.includes("@")) return "***@***.***"

  const [localPart, domain] = email.split("@")
  const [domainName, ...tld] = domain.split(".")

  const maskedLocal =
    localPart.length > 2
      ? localPart[0] + "***" + (localPart.includes(".") ? "." + localPart.split(".")[1]?.[0] + "**" : "")
      : "***"

  const maskedDomain = domainName.length > 2 ? domainName[0] + "*".repeat(Math.min(domainName.length - 1, 5)) : "***"

  return `${maskedLocal}@${maskedDomain}.${tld.join(".")}`
}

/**
 * Mask phone number: +1 (555) 123-4567 -> +1 (***) ***-4567
 */
export function maskPhone(phone: string): string {
  if (!phone) return "***-***-****"

  // Keep country code and last 4 digits visible
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 4) return "***-****"

  const lastFour = digits.slice(-4)
  const hasCountryCode = phone.startsWith("+")

  if (hasCountryCode) {
    // Format: +X (***) ***-XXXX
    const countryCode = digits.slice(0, digits.length - 10) || "1"
    return `+${countryCode} (***) ***-${lastFour}`
  }

  return `(***) ***-${lastFour}`
}

/**
 * Mask a generic string: Show first and last characters only
 */
export function maskString(str: string, visibleStart = 2, visibleEnd = 2): string {
  if (!str || str.length <= visibleStart + visibleEnd) return "***"

  const start = str.slice(0, visibleStart)
  const end = str.slice(-visibleEnd)
  const middle = "*".repeat(Math.min(str.length - visibleStart - visibleEnd, 6))

  return `${start}${middle}${end}`
}

/**
 * Contact data interface for external sources
 */
export interface ExternalContact {
  id: string
  email: string
  emailMasked: string
  name?: string
  phone?: string
  phoneMasked?: string
  company?: string
  tags?: string[]
  source: string
  importedAt: string
}

/**
 * Mask contact data for display
 */
export function maskContact(contact: Omit<ExternalContact, "emailMasked" | "phoneMasked">): ExternalContact {
  return {
    ...contact,
    emailMasked: maskEmail(contact.email),
    phoneMasked: contact.phone ? maskPhone(contact.phone) : undefined,
  }
}

/**
 * Log reveal action for audit purposes
 */
export async function logRevealAction(params: {
  userId: string
  contactId: string
  field: "email" | "phone"
  source: string
}): Promise<void> {
  // This would call the audit log API
  console.log("[Audit] Data reveal:", {
    ...params,
    timestamp: new Date().toISOString(),
    action: "CONTACT_DATA_REVEALED",
  })

  // In production, this would be:
  // await fetch('/api/messaging/audit-logs', {
  //   method: 'POST',
  //   body: JSON.stringify({
  //     action: 'CONTACT_DATA_REVEALED',
  //     ...params
  //   })
  // })
}
