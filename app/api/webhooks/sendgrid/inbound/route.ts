import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { processInboundEmail } from "@/lib/messaging/sendgrid"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60 // Allow up to 60 seconds for processing emails with attachments

// Note: Vercel serverless functions have a 4.5MB body size limit.
// If emails with large attachments fail, the POST request will be rejected before reaching this code.
// To handle larger attachments, consider using SendGrid's "Send raw" option and parsing attachments from the raw MIME.

function escapeRegex(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function extractName(fromField: string): string | undefined {
  const match = fromField?.match(/^"?([^"<]+)"?\s*</)
  return match ? match[1].trim() : undefined
}

function parseHeaders(headersStr: string): Record<string, string> {
  const headers: Record<string, string> = {}
  if (!headersStr) return headers

  const lines = headersStr.split("\n")
  let currentKey = ""
  let currentValue = ""

  for (const line of lines) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      currentValue += " " + line.trim()
    } else {
      if (currentKey) {
        headers[currentKey] = currentValue
      }
      const colonIndex = line.indexOf(":")
      if (colonIndex > 0) {
        currentKey = line.substring(0, colonIndex).trim()
        currentValue = line.substring(colonIndex + 1).trim()
      }
    }
  }
  if (currentKey) {
    headers[currentKey] = currentValue
  }

  return headers
}

function extractOrgFromDomain(domain: string): string {
  const parts = domain.split(".")
  if (parts.length >= 3 && parts[0] === "parse") {
    return parts[1]
  }
  return "default"
}

function decodeQuotedPrintable(input: string): string {
  return input
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
}

function cleanEmailBody(body: string): string {
  let clean = body

  const lines = clean.split(/\r?\n/)
  const newLines: string[] = []
  let inQuotedSection = false

  for (const line of lines) {
    if (/^On\s+.+wrote:$/i.test(line.trim())) {
      inQuotedSection = true
      continue
    }
    if (line.trim().startsWith(">")) {
      inQuotedSection = true
      continue
    }
    if (line.trim() === "--" || line.trim() === "-- ") {
      break
    }
    if (inQuotedSection && line.trim() === "") {
      continue
    }
    if (!inQuotedSection || (!line.trim().startsWith(">") && line.trim() !== "")) {
      if (!inQuotedSection) {
        newLines.push(line)
      }
    }
  }

  clean = newLines.join("\n").trim()

  const disclaimerPatterns = [
    /The content of this.*?email is confidential.*/is,
    /This email and any attachments.*?confidential.*/is,
    /www\.technoarete\.org/gi,
    /--=\d+/g,
  ]

  for (const pattern of disclaimerPatterns) {
    clean = clean.replace(pattern, "").trim()
  }

  return clean.trim()
}

interface MimeParseResult {
  text: string | null
  html: string | null
  attachments: Array<{
    filename: string
    content: string
    contentType: string
  }>
}

function parseMimeEmail(rawEmail: string): MimeParseResult {
  console.log("[MIME Parser] Starting parse of", rawEmail.length, "chars")

  let text: string | null = null
  let html: string | null = null
  const attachments: Array<{ filename: string; content: string; contentType: string }> = []

  try {
    // Find all Content-Type boundaries in the email
    const boundaryMatches = rawEmail.matchAll(/boundary="?([^"\r\n;]+)"?/gi)
    const boundaries: string[] = []
    for (const match of boundaryMatches) {
      boundaries.push(match[1].trim())
    }

    console.log("[MIME Parser] Found boundaries:", boundaries)

    if (boundaries.length === 0) {
      // No boundary - try simple split for non-multipart emails
      const parts = rawEmail.split(/\r?\n\r?\n/)
      if (parts.length > 1) {
        const body = parts.slice(1).join("\n\n")
        if (body.includes("<html") || body.includes("<div") || body.includes("<p>")) {
          html = body
        } else {
          text = cleanEmailBody(body)
        }
      }
      return { text, html, attachments }
    }

    // Process each boundary to find text/plain and text/html parts
    for (const boundary of boundaries) {
      const sections = rawEmail.split("--" + boundary)
      console.log("[MIME Parser] Processing boundary:", boundary, "sections:", sections.length)

      for (const section of sections) {
        if (section.trim() === "" || section.trim() === "--") continue

        const headerEndIndex = section.search(/\r?\n\r?\n/)
        if (headerEndIndex === -1) continue

        const headers = section.substring(0, headerEndIndex).toLowerCase()
        const body = section
          .substring(headerEndIndex)
          .replace(/^\r?\n\r?\n/, "")
          .trim()

        // Handle attachment parts - extract them instead of skipping
        if (headers.includes("content-disposition: attachment") || headers.includes("content-disposition:attachment") ||
            (headers.includes("content-disposition:") && headers.includes("filename="))) {
          console.log("[MIME Parser] Found attachment part in MIME")
          
          // Extract filename
          const filenameMatch = section.match(/filename="?([^"\r\n;]+)"?/i)
          const filename = filenameMatch ? filenameMatch[1].trim() : "attachment"
          
          // Extract content type
          const contentTypeMatch = headers.match(/content-type:\s*([^\s;\r\n]+)/i)
          const contentType = contentTypeMatch ? contentTypeMatch[1].trim() : "application/octet-stream"
          
          // Get the body content (should be base64 encoded)
          let content = body.replace(/\s/g, "") // Remove whitespace from base64
          
          // If it's not base64 encoded, encode it
          if (!headers.includes("base64")) {
            try {
              content = Buffer.from(body).toString("base64")
            } catch (e) {
              console.error("[MIME Parser] Failed to encode attachment:", e)
            }
          }
          
          if (content && content.length > 0) {
            attachments.push({ filename, content, contentType })
            console.log("[MIME Parser] Extracted attachment:", filename, contentType, content.length, "base64 chars")
          }
          continue
        }

        if (headers.includes("text/plain") && !text) {
          let content = body

          // Handle nested boundaries - if body starts with boundary, skip it
          if (content.startsWith("--")) {
            continue
          }

          if (headers.includes("quoted-printable")) {
            content = decodeQuotedPrintable(body)
          }
          if (headers.includes("base64")) {
            try {
              content = Buffer.from(body.replace(/\s/g, ""), "base64").toString("utf8")
            } catch (e) {
              console.error("[MIME Parser] Base64 decode error:", e)
            }
          }
          text = cleanEmailBody(content)
          console.log("[MIME Parser] Found text/plain:", text?.substring(0, 100))
        } else if (headers.includes("text/html") && !html) {
          let content = body

          // Handle nested boundaries
          if (content.startsWith("--")) {
            continue
          }

          if (headers.includes("quoted-printable")) {
            content = decodeQuotedPrintable(body)
          }
          if (headers.includes("base64")) {
            try {
              content = Buffer.from(body.replace(/\s/g, ""), "base64").toString("utf8")
            } catch (e) {
              console.error("[MIME Parser] Base64 decode error:", e)
            }
          }
          html = content
          console.log("[MIME Parser] Found text/html:", html?.substring(0, 100))
        }
      }

      // If we found content with this boundary, stop processing
      if (text || html) break
    }
  } catch (err) {
    console.error("[MIME Parser] Error:", err)
  }

  console.log("[MIME Parser] Complete - text:", text?.length, "html:", html?.length, "attachments:", attachments.length)
  return { text, html, attachments }
}

export async function GET(request: NextRequest) {
  console.log("[SendGrid Inbound] GET request received - webhook is accessible")
  return NextResponse.json({
    status: "ok",
    message: "SendGrid Inbound Parse webhook is active",
    timestamp: new Date().toISOString(),
    version: "v3", // Updated version to verify deployment
  })
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  console.log("=".repeat(60))
  console.log("[SendGrid Inbound] *** WEBHOOK RECEIVED ***")
  console.log("[SendGrid Inbound] Timestamp:", new Date().toISOString())
  console.log("[SendGrid Inbound] Request URL:", request.url)
  console.log("[SendGrid Inbound] Request headers:", Object.fromEntries(request.headers.entries()))

  try {
    const contentType = request.headers.get("content-type") || ""
    console.log("[SendGrid Inbound] Content-Type:", contentType)

    let emailData: any = {}

    if (contentType.includes("multipart/form-data")) {
      console.log("[SendGrid Inbound] Parsing multipart/form-data...")

      let formData: FormData
      try {
        const contentLength = request.headers.get("content-length")
        console.log("[SendGrid Inbound] Content-Length:", contentLength, "bytes")
        
        // Warn if content is very large (over 20MB)
        if (contentLength && parseInt(contentLength) > 20 * 1024 * 1024) {
          console.warn("[SendGrid Inbound] WARNING: Very large payload detected:", contentLength, "bytes")
        }
        
        formData = await request.formData()
        console.log("[SendGrid Inbound] FormData parsed successfully")
      } catch (formError) {
        console.error("[SendGrid Inbound] CRITICAL: Failed to parse formData:", formError)
        console.error("[SendGrid Inbound] This usually happens with large attachments or malformed data")
        // Return 200 to prevent SendGrid from retrying endlessly
        return NextResponse.json({
          received: true,
          processed: false,
          error: "Failed to parse form data - email may have been too large",
          details: formError instanceof Error ? formError.message : String(formError),
        })
      }

      const allKeys = Array.from(formData.keys())
      console.log("[SendGrid Inbound] ALL form data keys:", allKeys)

      console.log("[SendGrid Inbound] *** FULL FORMDATA DUMP ***")
      for (const key of allKeys) {
        const value = formData.get(key)
        if (value instanceof File) {
          console.log(
            `[SendGrid Inbound] KEY: "${key}" = FILE(name: ${value.name}, size: ${value.size}, type: ${value.type})`,
          )
        } else if (typeof value === "string") {
          const preview = value.length > 200 ? value.substring(0, 200) + "..." : value
          console.log(`[SendGrid Inbound] KEY: "${key}" = STRING(${value.length} chars): ${preview}`)
        } else {
          console.log(`[SendGrid Inbound] KEY: "${key}" = ${typeof value}`)
        }
      }
      console.log("[SendGrid Inbound] *** END FORMDATA DUMP ***")

      // Log key fields
      const rawText = formData.get("text")
      const rawHtml = formData.get("html")
      const rawEmail = formData.get("email")

      console.log("[SendGrid Inbound] Content field summary:")
      console.log("  - text:", rawText ? `${String(rawText).length} chars` : "null")
      console.log("  - html:", rawHtml ? `${String(rawHtml).length} chars` : "null")
      console.log("  - email (raw MIME):", rawEmail ? `${String(rawEmail).length} chars` : "null")

      let textValue: string | null = null
      let htmlValue: string | null = null

      // Try text fields first
      if (rawText && typeof rawText === "string" && rawText.trim()) {
        textValue = rawText.trim()
        console.log("[SendGrid Inbound] Using text field directly")
      }

      // Try HTML field
      if (rawHtml && typeof rawHtml === "string" && rawHtml.trim()) {
        htmlValue = rawHtml.trim()
        console.log("[SendGrid Inbound] Using html field directly")
      }

      // Parse raw MIME if no content found OR if we need to look for attachments
      let mimeAttachments: Array<{ filename: string; content: string; contentType: string }> = []
      
      if (rawEmail && typeof rawEmail === "string") {
        console.log("[SendGrid Inbound] Parsing raw MIME email for content and attachments...")
        const parsed = parseMimeEmail(rawEmail)
        
        // Use MIME content if we don't have text/html from form fields
        if (!textValue && parsed.text) {
          textValue = parsed.text
          console.log("[SendGrid Inbound] Using text from MIME:", textValue?.length)
        }
        if (!htmlValue && parsed.html) {
          htmlValue = parsed.html
          console.log("[SendGrid Inbound] Using html from MIME:", htmlValue?.length)
        }
        
        // Store MIME attachments for later use
        mimeAttachments = parsed.attachments
        console.log("[SendGrid Inbound] MIME attachments found:", mimeAttachments.length)
      }

      emailData = {
        from: formData.get("from") as string,
        fromName: extractName(formData.get("from") as string),
        to: formData.get("to") as string,
        subject: formData.get("subject") as string,
        text: textValue,
        html: htmlValue,
        headers: parseHeaders(formData.get("headers") as string),
        messageId: formData.get("Message-ID") as string,
        inReplyTo: formData.get("In-Reply-To") as string,
        attachments: [],
      }

      console.log("[SendGrid Inbound] Email data extracted:", {
        from: emailData.from,
        to: emailData.to,
        subject: emailData.subject,
        textLength: emailData.text?.length,
        htmlLength: emailData.html?.length,
      })

      console.log("[SendGrid Inbound] *** ATTACHMENT DETECTION ***")

      // Wrap all attachment processing in try-catch to ensure email is still saved even if attachments fail
      try {
        // Method 1: Check attachment-info field
        const attachmentInfo = formData.get("attachment-info")
        console.log("[SendGrid Inbound] attachment-info raw:", attachmentInfo)

        if (attachmentInfo) {
          try {
            const attachmentInfoParsed = JSON.parse(attachmentInfo as string)
            console.log("[SendGrid Inbound] Parsed attachment-info:", JSON.stringify(attachmentInfoParsed, null, 2))

            for (const [key, info] of Object.entries(attachmentInfoParsed as Record<string, any>)) {
              console.log("[SendGrid Inbound] Looking for attachment key:", key)
              const file = formData.get(key)
              console.log(
                "[SendGrid Inbound] formData.get('" + key + "'):",
                file ? `Found (type: ${typeof file}, isFile: ${file instanceof File})` : "null",
              )

              if (file instanceof File) {
                console.log("[SendGrid Inbound] Found file:", file.name, "size:", file.size, "type:", file.type)
                
                // Skip files larger than 10MB to prevent timeout/memory issues
                const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024 // 10MB
                if (file.size > MAX_ATTACHMENT_SIZE) {
                  console.warn("[SendGrid Inbound] Skipping large attachment:", file.name, "size:", file.size)
                  emailData.attachments.push({
                    filename: info.filename || file.name,
                    content: "", // Empty content for oversized files
                    contentType: info["content-type"] || file.type || "application/octet-stream",
                    skipped: true,
                    reason: "File too large (max 10MB)",
                  })
                  continue
                }
                
                try {
                  const buffer = await file.arrayBuffer()
                  console.log("[SendGrid Inbound] ArrayBuffer size:", buffer.byteLength)
                  emailData.attachments.push({
                    filename: info.filename || file.name,
                    content: Buffer.from(buffer).toString("base64"),
                    contentType: info["content-type"] || file.type,
                  })
                  console.log("[SendGrid Inbound] Attachment added successfully")
                } catch (bufferError) {
                  console.error("[SendGrid Inbound] Failed to get arrayBuffer:", bufferError)
                  // Still add the attachment metadata even if content failed
                  emailData.attachments.push({
                    filename: info.filename || file.name,
                    content: "",
                    contentType: info["content-type"] || file.type || "application/octet-stream",
                    skipped: true,
                    reason: "Failed to read file content",
                  })
                }
              } else if (file && typeof file === "string") {
                // Sometimes attachments come as base64 strings directly
                console.log("[SendGrid Inbound] File is a string, treating as base64, length:", file.length)
                emailData.attachments.push({
                  filename: info.filename || key,
                  content: file,
                  contentType: info["content-type"] || "application/octet-stream",
                })
              } else {
                console.log("[SendGrid Inbound] File not found or invalid type for key:", key)
              }
            }
          } catch (e) {
            console.error("[SendGrid Inbound] Failed to parse attachment-info:", e)
          }
        } else {
          console.log("[SendGrid Inbound] No attachment-info field found")
        }

        // Method 2: Check numbered attachments (attachment1, attachment2, etc.)
        console.log("[SendGrid Inbound] Checking numbered attachments...")
        for (let i = 1; i <= 10; i++) {
          const attachmentKey = `attachment${i}`
          const file = formData.get(attachmentKey)
          if (file) {
            console.log(
              "[SendGrid Inbound] Found",
              attachmentKey,
              "- type:",
              typeof file,
              "isFile:",
              file instanceof File,
            )
            if (file instanceof File && file.name) {
              console.log("[SendGrid Inbound] Numbered attachment:", attachmentKey, file.name, "size:", file.size)
              const alreadyExists = emailData.attachments.some((a: any) => a.filename === file.name)
              if (!alreadyExists) {
                const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024 // 10MB
                if (file.size > MAX_ATTACHMENT_SIZE) {
                  console.warn("[SendGrid Inbound] Skipping large numbered attachment:", file.name)
                  continue
                }
                try {
                  const buffer = await file.arrayBuffer()
                  emailData.attachments.push({
                    filename: file.name,
                    content: Buffer.from(buffer).toString("base64"),
                    contentType: file.type || "application/octet-stream",
                  })
                  console.log("[SendGrid Inbound] Numbered attachment added")
                } catch (bufferError) {
                  console.error("[SendGrid Inbound] Failed to get arrayBuffer for numbered attachment:", bufferError)
                }
              }
            }
          }
        }

        // Method 3: Check for any File instances in formData
        console.log("[SendGrid Inbound] Checking ALL keys for File instances...")
        for (const key of allKeys) {
          const value = formData.get(key)
          if (value instanceof File && value.size > 0) {
            const alreadyExists = emailData.attachments.some((a: any) => a.filename === value.name)
            if (!alreadyExists && !["text", "html", "email"].includes(key)) {
              console.log(
                "[SendGrid Inbound] Found additional File in key:",
                key,
                "name:",
                value.name,
                "size:",
                value.size,
              )
              try {
                const buffer = await value.arrayBuffer()
                emailData.attachments.push({
                  filename: value.name || key,
                  content: Buffer.from(buffer).toString("base64"),
                  contentType: value.type || "application/octet-stream",
                })
                console.log("[SendGrid Inbound] Additional file added from key:", key)
              } catch (bufferError) {
                console.error("[SendGrid Inbound] Failed to get arrayBuffer for", key, ":", bufferError)
              }
            }
          }
        }

        console.log("[SendGrid Inbound] *** ATTACHMENT DETECTION COMPLETE ***")
        console.log("[SendGrid Inbound] Total attachments from formData (before dedup):", emailData.attachments.length)
        
        // Deduplicate attachments by filename only
        // Same filename in a single inbound email = same file from different extraction methods
        const seenAttachments = new Map<string, boolean>()
        const uniqueAttachments: typeof emailData.attachments = []
        
        for (const att of emailData.attachments) {
          const key = att.filename
          if (!seenAttachments.has(key)) {
            seenAttachments.set(key, true)
            uniqueAttachments.push(att)
          } else {
            console.log("[SendGrid Inbound] Skipping duplicate attachment:", att.filename)
          }
        }
        
        emailData.attachments = uniqueAttachments
        console.log("[SendGrid Inbound] Total attachments after dedup:", emailData.attachments.length)
        
        // Method 4: Use MIME attachments as fallback if no attachments found in formData
        if (emailData.attachments.length === 0 && mimeAttachments.length > 0) {
          console.log("[SendGrid Inbound] Using MIME attachments as fallback:", mimeAttachments.length)
          for (const att of mimeAttachments) {
            emailData.attachments.push({
              filename: att.filename,
              content: att.content,
              contentType: att.contentType,
            })
          }
        }
        
        console.log("[SendGrid Inbound] Final total attachments:", emailData.attachments.length)
        emailData.attachments.forEach((a: any, i: number) => {
          console.log(
            `[SendGrid Inbound] Attachment ${i + 1}: ${a.filename} (${a.contentType}, ${a.content?.length || 0} base64 chars)`,
          )
        })
      } catch (error) {
        console.error("[SendGrid Inbound] Error processing attachments:", error)
        // Still try MIME attachments if formData processing failed
        if (mimeAttachments.length > 0) {
          console.log("[SendGrid Inbound] Using MIME attachments after error:", mimeAttachments.length)
          emailData.attachments = mimeAttachments.map(att => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
          }))
        }
      }
    } else {
      console.log("[SendGrid Inbound] Non-multipart request, parsing as JSON")
      try {
        emailData = await request.json()
      } catch (jsonError) {
        console.error("[SendGrid Inbound] Failed to parse JSON:", jsonError)
        return NextResponse.json({
          received: true,
          processed: false,
          error: "Failed to parse request body",
        })
      }
    }

    // Look up organization
    const toDomain = emailData.to?.split("@")[1] || ""
    const orgSlug = extractOrgFromDomain(toDomain)

    console.log("[SendGrid Inbound] Looking up organization for domain:", toDomain)

    let organizationId = process.env.DEFAULT_ORGANIZATION_ID

    if (toDomain) {
      try {
        const orgs = await sql`
          SELECT o.id, o.name
          FROM "Organization" o
          LEFT JOIN organization_email_configs oec ON oec."organizationId" = o.id AND oec.purpose = 'messaging'
          WHERE oec."sendgridInboundDomain" = ${toDomain}
          OR o.slug = ${orgSlug}
          LIMIT 1
        `

        if (orgs.length > 0) {
          organizationId = orgs[0].id
          console.log("[SendGrid Inbound] Using organization:", orgs[0].name)
        }
      } catch (dbError) {
        console.error("[SendGrid Inbound] Database error looking up org:", dbError)
      }
    }

    if (!organizationId) {
      console.error("[SendGrid Inbound] Could not determine organization")
      return NextResponse.json({
        received: true,
        processed: false,
        error: "Organization not found",
      })
    }

    console.log("[SendGrid Inbound] Processing email for org:", organizationId)

    const result = await processInboundEmail(emailData, organizationId)

    const elapsed = Date.now() - startTime
    console.log("[SendGrid Inbound] Processing complete in", elapsed, "ms, result:", result)
    console.log("=".repeat(60))

    if (!result.success) {
      return NextResponse.json({
        received: true,
        processed: false,
        error: result.error,
      })
    }

    return NextResponse.json({
      received: true,
      processed: true,
      threadId: result.threadId,
      messageId: result.messageId,
      elapsed,
    })
  } catch (error) {
    console.error("[SendGrid Inbound] Webhook error:", error)
    return NextResponse.json({
      received: true,
      processed: false,
      error: (error as Error).message,
    })
  }
}
