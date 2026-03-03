/**
 * Contact Information Detection & Masking System
 * Detects and blocks sharing of personal contact information in messages
 */

export type ViolationType = "EMAIL" | "PHONE" | "SOCIAL_MEDIA" | "WHATSAPP" | "SKYPE" | "OTHER"

export interface DetectedViolation {
  type: ViolationType
  content: string
  pattern: string
  startIndex: number
  endIndex: number
}

export interface DetectionResult {
  hasViolations: boolean
  violations: DetectedViolation[]
  redactedContent: string
}

function extractPlainText(html: string): string {
  // Server-side HTML entity decoding (no document available)
  let plainText = html

  // Decode common HTML entities manually (server-safe)
  const htmlEntities: Record<string, string> = {
    "&nbsp;": " ",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&#x27;": "'",
    "&#x2F;": "/",
    "&#60;": "<",
    "&#62;": ">",
  }

  for (const [entity, char] of Object.entries(htmlEntities)) {
    plainText = plainText.replace(new RegExp(entity, "gi"), char)
  }

  // Decode numeric entities (&#123; format)
  plainText = plainText.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number.parseInt(code, 10)))

  // Decode hex entities (&#x1A; format)
  plainText = plainText.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(Number.parseInt(code, 16)))

  // Fix garbled UTF-8 bullet characters (mojibake from charset mismatch)
  plainText = plainText.replace(/â€¢/g, "•")
  plainText = plainText.replace(/Â©/g, "©")
  plainText = plainText.replace(/Â/g, "")

  // Replace <br>, <br/>, <p>, <div> tags with newlines before stripping HTML
  plainText = plainText.replace(/<br\s*\/?>/gi, "\n")
  plainText = plainText.replace(/<\/p>/gi, "\n")
  plainText = plainText.replace(/<\/div>/gi, "\n")
  plainText = plainText.replace(/<\/li>/gi, "\n")
  plainText = plainText.replace(/<\/h[1-6]>/gi, "\n")
  plainText = plainText.replace(/<hr\s*\/?>/gi, "\n---\n")

  // Remove remaining HTML tags
  plainText = plainText.replace(/<[^>]*>/g, " ")

  // Clean up multiple spaces on each line (preserve newlines)
  plainText = plainText
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")

  // Collapse 3+ consecutive newlines into 2
  plainText = plainText.replace(/\n{3,}/g, "\n\n").trim()

  return plainText
}

// Contact detection patterns with named captures
const DETECTION_PATTERNS: Record<ViolationType, RegExp[]> = {
  EMAIL: [
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
    /\b[a-zA-Z0-9._%+-]+\s*\[at\]\s*[a-zA-Z0-9.-]+\s*\[dot\]\s*[a-zA-Z]{2,}/gi, // Obfuscated with brackets
  ],
  PHONE: [
    /\+\d{1,4}[-.\s]?\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{3,9}/g, // International (must start with +)
    /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, // US format (10 digits with separators)
    /\b\d{5}[-.\s]?\d{5}\b/g, // 10-digit with separator in middle
    /\b\d{4}[-.\s]?\d{3}[-.\s]?\d{3}\b/g, // Other 10-digit formats
    /\b\d{10,15}\b/g, // Plain numbers (10-15 digits minimum)
  ],
  SOCIAL_MEDIA: [
    /(?:https?:\/\/)?(?:www\.)?facebook\.com\/[a-zA-Z0-9._-]+/gi,
    /(?:https?:\/\/)?(?:www\.)?fb\.com\/[a-zA-Z0-9._-]+/gi,
    /(?:https?:\/\/)?(?:www\.)?twitter\.com\/[a-zA-Z0-9_]+/gi,
    /(?:https?:\/\/)?(?:www\.)?x\.com\/[a-zA-Z0-9_]+/gi,
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in\/)?[a-zA-Z0-9_-]+/gi,
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-zA-Z0-9._]+/gi,
    /(?:https?:\/\/)?(?:www\.)?t\.me\/[a-zA-Z0-9_]+/gi, // Telegram
    /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._]+/gi,
    /@[a-zA-Z0-9_]{3,}(?:\s|$)/g, // Social handles like @username
  ],
  WHATSAPP: [
    /(?:https?:\/\/)?wa\.me\/\+?\d+/gi,
    /(?:https?:\/\/)?api\.whatsapp\.com\/send\?phone=\d+/gi,
    /whatsapp:?\s*\+?\d{10,}/gi,
    /\bwhatsapp\s*:?\s*\d{10,}/gi,
  ],
  SKYPE: [/skype:\s*[a-zA-Z0-9._-]+/gi, /\bskype\s*:?\s*[a-zA-Z0-9._-]+/gi],
  OTHER: [
    /(?:https?:\/\/)?(?:www\.)?discord\.gg\/[a-zA-Z0-9]+/gi,
    /(?:https?:\/\/)?(?:www\.)?zoom\.us\/j\/\d+/gi,
    /(?:https?:\/\/)?meet\.google\.com\/[a-z-]+/gi,
    // Address detection: lines starting with "Address" label followed by the value
    /Address\s*(no|number)?\.?\s*[:\-]+\s*.+/gi,
    // Fax number detection
    /Fax\s*(no|number|num)?\.?\s*[:\-]+\s*\+?[\d\s.\-()]+/gi,
  ],
}

// Masking replacements
const MASKING_LABELS: Record<ViolationType, string> = {
  EMAIL: "[email hidden]",
  PHONE: "[phone hidden]",
  SOCIAL_MEDIA: "[social link hidden]",
  WHATSAPP: "[whatsapp hidden]",
  SKYPE: "[skype hidden]",
  OTHER: "[contact hidden]",
}

/**
 * Detect contact information in text
 * Enhanced to properly handle HTML content and decode entities
 */
export function detectContactInfo(text: string): DetectionResult {
  const plainText = extractPlainText(text)

  const violations: DetectedViolation[] = []
  let redactedContent = plainText

  // Check each pattern type
  for (const [type, patterns] of Object.entries(DETECTION_PATTERNS) as [ViolationType, RegExp[]][]) {
    for (const pattern of patterns) {
      // Reset regex state
      pattern.lastIndex = 0
      let match: RegExpExecArray | null

      while ((match = pattern.exec(plainText)) !== null) {
        const content = match[0]

        // Skip if this position was already captured by a more specific pattern
        const alreadyCaptured = violations.some(
          (v) =>
            (match!.index >= v.startIndex && match!.index < v.endIndex) ||
            (match!.index + content.length > v.startIndex && match!.index + content.length <= v.endIndex),
        )

        // Skip numbers that appear in currency/amount context
        // e.g., "rs 4000", "$500", "INR 10,000", "USD 1000", "fee of 5000"
        if (type === "PHONE") {
          const precedingText = plainText.substring(Math.max(0, match.index - 30), match.index).toLowerCase()
          const currencyContext = /(?:rs\.?|inr|usd|eur|gbp|cad|aud|\$|£|€|₹|amount|payment|fee|price|cost|charge|rupee|dollar|budget|salary|rent|deposit|balance|total|sum|credited|debited|received|paid|refund)\s*$/i
          if (currencyContext.test(precedingText)) {
            continue
          }
          // Also skip if the matched content is purely digits and fewer than 7 digits total
          const digitCount = content.replace(/\D/g, "").length
          if (digitCount < 7) {
            continue
          }
        }

        if (!alreadyCaptured && content.length > 3) {
          violations.push({
            type,
            content,
            pattern: pattern.source,
            startIndex: match.index,
            endIndex: match.index + content.length,
          })
        }
      }
    }
  }

  // Sort violations by position (descending) for proper replacement
  violations.sort((a, b) => b.startIndex - a.startIndex)

  // Redact content
  for (const violation of violations) {
    redactedContent =
      redactedContent.slice(0, violation.startIndex) +
      MASKING_LABELS[violation.type] +
      redactedContent.slice(violation.endIndex)
  }

  // Re-sort by position (ascending) for reporting
  violations.sort((a, b) => a.startIndex - b.startIndex)

  return {
    hasViolations: violations.length > 0,
    violations,
    redactedContent,
  }
}

/**
 * Validate message content before sending
 * Returns error messages if violations found
 */
export function validateMessageContent(content: string): {
  isValid: boolean
  errors: string[]
  violations: DetectedViolation[]
} {
  const result = detectContactInfo(content)

  if (!result.hasViolations) {
    return { isValid: true, errors: [], violations: [] }
  }

  const errors = result.violations.map((v) => {
    switch (v.type) {
      case "EMAIL":
        return `Email address detected: "${v.content}"`
      case "PHONE":
        return `Phone number detected: "${v.content}"`
      case "SOCIAL_MEDIA":
        return `Social media link detected: "${v.content}"`
      case "WHATSAPP":
        return `WhatsApp contact detected: "${v.content}"`
      case "SKYPE":
        return `Skype contact detected: "${v.content}"`
      default:
        return `Contact information detected: "${v.content}"`
    }
  })

  return {
    isValid: false,
    errors,
    violations: result.violations,
  }
}

/**
 * Redact contact info from customer messages (for sales view)
 */
export function redactContactInfo(text: string): string {
  return detectContactInfo(text).redactedContent
}

/**
 * Get human-readable violation type label
 */
export function getViolationTypeLabel(type: ViolationType): string {
  const labels: Record<ViolationType, string> = {
    EMAIL: "Email Address",
    PHONE: "Phone Number",
    SOCIAL_MEDIA: "Social Media Link",
    WHATSAPP: "WhatsApp Number",
    SKYPE: "Skype ID",
    OTHER: "Contact Information",
  }
  return labels[type] || "Unknown"
}
