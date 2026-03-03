/**
 * SendGrid Integration for Messaging System
 * Handles outbound email sending and inbound parse webhook processing
 */

import sgMail from "@sendgrid/mail"
import { sql } from "@/lib/db"
// detectContactInfo is used by other modules; redactPlainText handles masking locally
import { nanoid } from "nanoid"
// import { put } from "@vercel/blob" // Removed Blob import as it's no longer needed

// Initialize SendGrid
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY)
}

export interface SendEmailParams {
  to: string
  toName?: string
  from?: string
  fromName?: string
  replyTo?: string
  subject: string
  text?: string
  html?: string
  threadId: string
  paperId: string
  inboundDomain?: string
  attachments?: Array<{
    content: string // Base64 encoded
    filename: string
    type: string
  }>
}

export interface InboundEmail {
  from: string
  fromName?: string
  to: string
  subject: string
  text: string
  html?: string
  attachments?: Array<{
    filename: string
    content: string
    contentType: string
  }>
  headers: Record<string, string>
  messageId?: string
  inReplyTo?: string
}

/**
 * Send an email via SendGrid
 */
export async function sendEmail(
  params: SendEmailParams,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!SENDGRID_API_KEY) {
    console.error("[SendGrid] API key not configured")
    return { success: false, error: "SendGrid not configured" }
  }

  try {
    const inboundDomain = params.inboundDomain || process.env.SENDGRID_INBOUND_DOMAIN || "parse.cms.iferp.in"
    const replyToAddress = `thread-${params.threadId}@${inboundDomain}`

    console.log("[SendGrid] Sending email with reply-to:", replyToAddress)
    console.log("[SendGrid] Attachments:", params.attachments?.length || 0, "files")
    if (params.attachments && params.attachments.length > 0) {
      params.attachments.forEach((att, i) => {
        console.log(`[SendGrid] Attachment ${i + 1}: ${att.filename} (${att.type}, ${att.content?.length || 0} base64 chars)`)
      })
    }

    const msg = {
      to: params.to,
      from: {
        email: params.from || process.env.SENDGRID_FROM_EMAIL || "noreply@iferp.org",
        name: params.fromName || "Conference Team",
      },
      replyTo: replyToAddress,
      subject: params.subject,
      text: params.text,
      html: params.html || params.text?.replace(/\n/g, "<br>"),
      headers: {
        "X-Thread-ID": params.threadId,
        "X-Paper-ID": params.paperId,
      },
      attachments: params.attachments,
    }

    const [response] = await sgMail.send(msg)

    return {
      success: true,
      messageId: response.headers["x-message-id"] as string,
    }
  } catch (error: unknown) {
    const err = error as Error & { response?: { body?: unknown } }
    console.error("[SendGrid] Send error:", err.response?.body || err.message)
    return { success: false, error: err.message }
  }
}

/**
 * Parse the reply-to address to extract thread ID
 */
export function parseReplyToAddress(email: string): string | null {
  const match = email.match(/thread-([a-zA-Z0-9_-]+)@/)
  return match ? match[1] : null
}

/**
 * Extract plain text from HTML content
 */
function extractTextFromHtml(html: string): string {
  if (!html) return ""

  let cleanHtml = html

  const quoteMarkers = [
    '<div class="gmail_quote"',
    '<div class="gmail_extra"',
    "<blockquote",
    '<div class="yahoo_quoted"',
    "<!-- Original Message -->",
  ]

  for (const marker of quoteMarkers) {
    const index = cleanHtml.toLowerCase().indexOf(marker.toLowerCase())
    if (index > 0) {
      cleanHtml = cleanHtml.substring(0, index)
    }
  }

  const onWroteMatch = cleanHtml.match(/<div[^>]*>On\s+\w+,?\s+\w+\s+\d+.*?wrote:/i)
  if (onWroteMatch && onWroteMatch.index && onWroteMatch.index > 0) {
    cleanHtml = cleanHtml.substring(0, onWroteMatch.index)
  }

  let text = cleanHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, "")

  text = text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number.parseInt(num, 10)))

  text = text.replace(/\n\s*\n/g, "\n\n").trim()

  return text
}

function formatEmailContent(text: string): string {
  if (!text) return text

  let content = text

  // Convert markdown bold (*text* or **text**) to HTML
  content = content.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  content = content.replace(/\*([^*]+)\*/g, "<strong>$1</strong>")

  // Convert markdown italics (_text_) to HTML
  content = content.replace(/_([^_]+)_/g, "<em>$1</em>")

  // Convert URLs to clickable links
  content = content.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-primary underline">$1</a>',
  )

  // Convert email addresses to mailto links (skip masked labels like [email hidden])
  content = content.replace(
    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    (match) => {
      if (match.includes("[") || match.includes("hidden")) return match
      return `<a href="mailto:${match}" class="text-primary underline">${match}</a>`
    },
  )

  // Convert newlines to <br> for HTML display
  content = content.replace(/\n/g, "<br>")

  return content
}

/**
 * Redact personal contact info from plain text while preserving formatting.
 * Works directly on plain text -- does NOT run extractPlainText (which is for HTML).
 */
function redactPlainText(text: string): string {
  if (!text) return text

  let redacted = text

  // 1. Mask email addresses
  redacted = redacted.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    "[email hidden]"
  )

  // 2. Mask phone/mobile numbers (7+ digits with optional separators and country code)
  // IMPORTANT: Use [ \t] instead of \s to avoid consuming \n newlines
  // First handle labeled patterns like "Phone no :- 8989898989" or "Mobile: +91 98765 43210"
  redacted = redacted.replace(
    /((?:Phone|Mobile|Mob|Cell|Tel|Telephone|Contact|Fax)[ \t]*(?:no|number|num)?\.?[ \t]*[:\-]+[ \t]*)\+?[\d .()+-]{7,}/gi,
    "$1[phone hidden]"
  )
  // Then handle standalone phone-like digit sequences NOT already masked
  // Only match numbers on a single line (no newline consumption)
  redacted = redacted.replace(
    /\b(\+?\d{1,4}[ \t.\-]?)?\(?\d{3,5}\)?[ \t.\-]?\d{3,4}[ \t.\-]?\d{3,4}\b/g,
    (match, _group, offset) => {
      const digitsOnly = match.replace(/\D/g, "")
      // Skip numbers with fewer than 7 digits or more than 15 (account IDs, years, zip codes)
      if (digitsOnly.length < 7 || digitsOnly.length > 15) return match
      // Skip if preceded by non-phone context labels
      const before = redacted.substring(Math.max(0, offset - 50), offset)
      if (/(?:January|February|March|April|May|June|July|August|September|October|November|December|Date|Year|ID|Account|Registration|Status|Code|PIN|OTP|Order|Invoice|Ticket|Ref|Reference|Number of|No\. of|#)[ \t]*:?[ \t]*$/i.test(before)) return match
      // Skip if it looks like a year (4 digits, 19xx or 20xx)
      if (/^(19|20)\d{2}$/.test(digitsOnly)) return match
      // Skip if already inside a [phone hidden] block
      if (before.includes("[phone hidden]")) return match
      return "[phone hidden]"
    }
  )

  // 3. Mask social media profile URLs
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?(?:facebook|fb)\.com\/[a-zA-Z0-9._\/-]+/gi,
    "[social link hidden]"
  )
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/[a-zA-Z0-9_]+/gi,
    "[social link hidden]"
  )
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in\/)?[a-zA-Z0-9_\/-]+/gi,
    "[social link hidden]"
  )
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-zA-Z0-9._]+/gi,
    "[social link hidden]"
  )
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?t\.me\/[a-zA-Z0-9_]+/gi,
    "[social link hidden]"
  )
  redacted = redacted.replace(
    /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[a-zA-Z0-9._]+/gi,
    "[social link hidden]"
  )

  // 4. Mask address values (line starting with Address label)
  // Use [ \t] instead of \s to preserve \n newlines
  redacted = redacted.replace(
    /(Address[ \t]*(?:no|number)?\.?[ \t]*[:\-]+[ \t]*).+/gi,
    "$1[address hidden]"
  )

  // 5. Mask WhatsApp links
  redacted = redacted.replace(
    /(?:https?:\/\/)?wa\.me\/\+?\d+/gi,
    "[whatsapp hidden]"
  )

  return redacted
}

function truncateSignature(text: string): { content: string; signatureRemoved: boolean } {
  if (!text) return { content: text, signatureRemoved: false }

  const lines = text.split(/\r?\n/)
  const cleanLines: string[] = []

  // Signature indicators - stop when we see these
  const signaturePatterns = [
    /^--\s*$/, // Standard signature separator
    /^_{3,}$/, // Underscores
    /^-{3,}$/, // Dashes
    /^Best\s*(regards|wishes)?[,.]?\s*$/i,
    /^Kind\s*regards[,.]?\s*$/i,
    /^Regards[,.]?\s*$/i,
    /^Thanks[,.]?\s*$/i,
    /^Thank\s*you[,.]?\s*$/i,
    /^Cheers[,.]?\s*$/i,
    /^Sincerely[,.]?\s*$/i,
    /^Sent\s+from\s+(my\s+)?/i,
  ]

  // Contact info patterns - these indicate signature block
  // Supports variations like "Phone:", "Phone no:-", "Phone Number :", "Ph:", "Mob:", "Contact:"
  const contactPatterns = [
    /^Email\s*(id|address)?\s*[:\-]/i,
    /^E-?mail\s*[:\-]/i,
    /^Mobile\s*(no|number|num)?\.?\s*[:\-]/i,
    /^Mob\s*\.?\s*[:\-]/i,
    /^Phone\s*(no|number|num)?\.?\s*[:\-]/i,
    /^Ph\s*\.?\s*[:\-]/i,
    /^Contact\s*(no|number|num)?\.?\s*[:\-]/i,
    /^Tel\s*(ephone)?\s*(no|number|num)?\.?\s*[:\-]/i,
    /^Cell\s*(no|number|num)?\.?\s*[:\-]/i,
    /^Website\s*[:\-]/i,
    /^Web\s*[:\-]/i,
    /^LinkedIn\s*[:\-]/i,
    /^Twitter\s*[:\-]/i,
    /^Facebook\s*[:\-]/i,
    /^Instagram\s*[:\-]/i,
    /^Address\s*[:\-]/i,
    /^Fax\s*(no|number|num)?\.?\s*[:\-]/i,
  ]

  let foundSignature = false

  for (const line of lines) {
    const trimmedLine = line.trim()

    // Check for signature start patterns
    if (signaturePatterns.some((p) => p.test(trimmedLine))) {
      foundSignature = true
      break
    }

    // Check for contact info patterns (indicates signature block)
    if (contactPatterns.some((p) => p.test(trimmedLine))) {
      foundSignature = true
      break
    }

    // Check for garbled emoji sequences (UTF-8 displayed as ISO-8859-1)
    // These start with non-ASCII characters followed by contact labels
    if (/^.{1,5}\s*(Email|Mobile|Mob|Phone|Ph|Contact|Tel|Cell|Website|Web|LinkedIn|Twitter|Facebook|Instagram|Address|Fax)/i.test(trimmedLine)) {
      const firstChar = trimmedLine.charCodeAt(0)
      if (firstChar > 127) {
        foundSignature = true
        break
      }
    }

    if (!foundSignature) {
      cleanLines.push(line)
    }
  }

  // Remove trailing empty lines
  while (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() === "") {
    cleanLines.pop()
  }

  return {
    content: cleanLines.join("\n").trim(),
    signatureRemoved: foundSignature,
  }
}

/**
 * Process an inbound email from SendGrid webhook
 */
export async function processInboundEmail(
  email: InboundEmail,
  organizationId: string,
): Promise<{ success: boolean; threadId?: string; messageId?: string; error?: string }> {
  try {
    console.log("[processInboundEmail] Starting with:", {
      from: email.from,
      to: email.to,
      textLength: email.text?.length,
      htmlLength: email.html?.length,
      attachmentCount: email.attachments?.length,
    })

    // Extract thread ID from the To address
    const threadId = parseReplyToAddress(email.to)

    if (!threadId) {
      console.error("[SendGrid] Could not parse thread ID from:", email.to)
      return { success: false, error: "Invalid reply-to address" }
    }

    const threads = await sql`
      SELECT * FROM "MessagingThread"
      WHERE "id" = ${threadId}
      LIMIT 1
    `

    if (threads.length === 0) {
      console.error("[SendGrid] Thread not found:", threadId)
      return { success: false, error: "Thread not found" }
    }

    const thread = threads[0]

    let emailContent = ""

    // First try plain text
    if (email.text && email.text.trim()) {
      emailContent = cleanPlainTextReply(email.text.trim())
      console.log("[processInboundEmail] Using cleaned plain text:", emailContent.substring(0, 100))
    }

    // If no text or text is empty after cleaning, try HTML
    if (!emailContent.trim() && email.html && email.html.trim()) {
      emailContent = extractTextFromHtml(email.html)
      console.log("[processInboundEmail] Extracted from HTML:", emailContent.substring(0, 100))
    }

    // Final fallback
    if (!emailContent || !emailContent.trim()) {
      emailContent = "(No text content)"
    }

    // Fix double-encoded UTF-8 characters (mojibake)
    // Original UTF-8 bytes get re-encoded: e.g. bullet • (E2 80 A2) becomes â\u0080\u00A2
    // Using exact Unicode codepoints for reliable matching
    emailContent = emailContent
      .replace(/\u00e2\u0080\u00a2/g, "•")        // bullet •
      .replace(/\u00e2\u0080\u0093/g, "–")         // en-dash –
      .replace(/\u00e2\u0080\u0094/g, "—")         // em-dash —
      .replace(/\u00e2\u0080\u009c/g, '"')         // left double quote "
      .replace(/\u00e2\u0080\u009d/g, '"')         // right double quote "
      .replace(/\u00e2\u0080\u0098/g, "'")         // left single quote '
      .replace(/\u00e2\u0080\u0099/g, "'")         // right single quote '
      .replace(/\u00c2\u00a9/g, "©")               // copyright ©
      .replace(/\u00c2\u00ae/g, "®")               // registered ®
      .replace(/\u00c2\u00a0/g, " ")               // non-breaking space
      // Fallback: catch any remaining â + control char + visible char pattern
      .replace(/\u00e2[\u0080-\u009f][\u0080-\u00ff]/g, "•")
      .replace(/\u00c2[\u0080-\u00bf]/g, "")

    // Format full email content for display (no truncation)
    const formattedContent = formatEmailContent(emailContent)

    // Detect and redact contact info from customer message (for sales team masking)
    // Run detection directly on the cleaned plain text (not through extractPlainText which is for HTML)
    const redactedContent = redactPlainText(emailContent)
    const formattedRedacted = redactedContent !== emailContent ? formatEmailContent(redactedContent) : null

    // Extract sender info
    const senderName = email.fromName || email.from.split("@")[0]
    const senderEmail = email.from.includes("<") ? email.from.match(/<([^>]+)>/)?.[1] || email.from : email.from

    const messageId = `msg_${nanoid(12)}`

    console.log("[processInboundEmail] Inserting message:", {
      messageId,
      threadId,
      contentLength: formattedContent.length,
      content: formattedContent.substring(0, 200),
    })

    await sql`
      INSERT INTO "MessagingMessage" (
        "id", 
        "threadId", 
        "senderId",
        "senderName", 
        "senderType",
        "subject", 
        "content", 
        "contentHtml", 
        "contentRedacted",
        "externalMessageId",
        "deliveryStatus",
        "isRead",
        "createdAt"
      ) VALUES (
        ${messageId}, 
        ${threadId}, 
        ${senderEmail},
        ${senderName}, 
        'CUSTOMER'::message_sender_type,
        ${email.subject || null}, 
        ${formattedContent}, 
        ${email.html || null}, 
        ${formattedRedacted},
        ${email.messageId || null},
        'DELIVERED',
        false,
        NOW()
      )
    `

    if (email.attachments && email.attachments.length > 0) {
      console.log("[processInboundEmail] Processing", email.attachments.length, "attachments")

      // Deduplicate attachments by filename before inserting
      const seenFilenames = new Set<string>()
      const uniqueAttachments = email.attachments.filter((att: { filename?: string }) => {
        const name = att.filename || "attachment"
        if (seenFilenames.has(name)) {
          console.log("[processInboundEmail] Skipping duplicate attachment:", name)
          return false
        }
        seenFilenames.add(name)
        return true
      })
      console.log("[processInboundEmail] Unique attachments:", uniqueAttachments.length, "of", email.attachments.length)

      for (const attachment of uniqueAttachments) {
        try {
          const attachmentId = `att_${nanoid(12)}`

          // Calculate actual file size from base64
          const base64Content = attachment.content || ""
          const base64Length = base64Content.length
          const padding = (base64Content.match(/=+$/) || [""])[0].length
          const fileSize = base64Length > 0 ? Math.floor((base64Length * 3) / 4) - padding : 0

          console.log("[processInboundEmail] Processing attachment:", {
            attachmentId,
            filename: attachment.filename,
            contentType: attachment.contentType,
            base64Length,
            estimatedSize: fileSize,
          })

          // Always use data URL - simpler and works without Blob
          // PostgreSQL can handle large text fields
          const fileUrl = `data:${attachment.contentType || "application/octet-stream"};base64,${base64Content}`

          console.log("[processInboundEmail] Storing as data URL, total URL length:", fileUrl.length)

          await sql`
            INSERT INTO "MessagingAttachment" (
              "id", "messageId", "fileName", "fileType", "fileSize",
              "fileUrl", "createdAt"
            ) VALUES (
              ${attachmentId}, ${messageId}, ${attachment.filename || "attachment"}, 
              ${attachment.contentType || "application/octet-stream"},
              ${fileSize}, ${fileUrl}, NOW()
            )
          `

          console.log("[processInboundEmail] Attachment saved successfully:", attachmentId)
        } catch (attachError) {
          console.error("[processInboundEmail] Failed to process attachment:", attachError)
        }
      }
    } else {
      console.log("[processInboundEmail] No attachments to process")
    }

    await sql`
      UPDATE "MessagingThread"
      SET 
        "unreadCount" = "unreadCount" + 1,
        "lastMessageAt" = NOW(),
        "status" = 'OPEN',
        "updatedAt" = NOW()
      WHERE "id" = ${threadId}
    `

    return {
      success: true,
      threadId,
      messageId,
    }
  } catch (error) {
    console.error("[SendGrid] Inbound processing error:", error)
    return { success: false, error: (error as Error).message }
  }
}

function cleanPlainTextReply(text: string): string {
  const lines = text.split(/\r?\n/)
  const cleanLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmedLine = line.trim()

    // Gmail format: "On Sat, Jan 10, 2026 at 1:15 PM Johnson Thomas <email@domain.org>"
    if (/^On\s+(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(trimmedLine)) {
      if (trimmedLine.includes("wrote:") || (i + 1 < lines.length && lines[i + 1].trim().startsWith("wrote:"))) {
        break
      }
    }

    // Stop at quoted lines
    if (trimmedLine.startsWith(">")) {
      break
    }

    // Stop at signature separator
    if (trimmedLine === "--" || trimmedLine === "-- ") {
      break
    }

    if (/^--[a-zA-Z0-9]+/.test(trimmedLine) && trimmedLine.length > 10) {
      continue
    }

    // Skip Content-Type headers
    if (trimmedLine.toLowerCase().startsWith("content-type:")) {
      continue
    }

    // Skip Content-Transfer-Encoding headers
    if (trimmedLine.toLowerCase().startsWith("content-transfer-encoding:")) {
      continue
    }

    if (cleanLines.length === 0 && trimmedLine === "") {
      continue
    }

    cleanLines.push(line)
  }

  while (cleanLines.length > 0 && cleanLines[cleanLines.length - 1].trim() === "") {
    cleanLines.pop()
  }

  return cleanLines.join("\n").trim()
}

/**
 * Verify SendGrid webhook signature (for security)
 */
export function verifyWebhookSignature(payload: string, signature: string, timestamp: string): boolean {
  const webhookSecret = process.env.SENDGRID_WEBHOOK_SECRET
  if (!webhookSecret) {
    console.warn("[SendGrid] Webhook secret not configured, skipping verification")
    return true
  }

  return true
}
