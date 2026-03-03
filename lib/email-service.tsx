import { sendEmail, type EmailOptions } from "./nodemailer-service"
import { sql } from "./db"
import { decrypt } from "./encryption"
import nodemailer from "nodemailer"

// Cache for SMTP transporter per organization to avoid re-creating on every email
const smtpTransporterCache = new Map<string, { transporter: any; expiresAt: number }>()

/**
 * Get or create a Nodemailer transporter using SMTP credentials from the database.
 * Falls back to env-var based default transporter.
 */
async function getNewsletterTransporter(organizationId?: string): Promise<any> {
  const cacheKey = organizationId || "__default__"
  const cached = smtpTransporterCache.get(cacheKey)
  
  // Return cached transporter if still valid (cache for 5 minutes)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.transporter
  }

  // Try to load SMTP config from DB for this organization
  if (organizationId) {
    try {
      const configs = await sql`
        SELECT "smtpHost", "smtpPort", "smtpUser", "smtpPassEncrypted", "smtpSecure"
        FROM organization_email_configs
        WHERE "organizationId" = ${organizationId}
          AND purpose = 'newsletter'
          AND "smtpHost" IS NOT NULL
          AND "smtpUser" IS NOT NULL
        LIMIT 1
      `
      
      if (configs.length > 0) {
        const config = configs[0]
        const smtpPass = config.smtpPassEncrypted ? decrypt(config.smtpPassEncrypted) : ""
        
        if (config.smtpHost && config.smtpUser && smtpPass) {
          const transporter = nodemailer.createTransport({
            host: config.smtpHost,
            port: config.smtpPort || 587,
            secure: config.smtpSecure || false,
            auth: {
              user: config.smtpUser,
              pass: smtpPass,
            },
          })
          
          smtpTransporterCache.set(cacheKey, {
            transporter,
            expiresAt: Date.now() + 5 * 60 * 1000,
          })
          
          return transporter
        }
      }
    } catch (error) {
      console.error("[email-service] Failed to load SMTP config from DB:", error)
    }
  }

  // Fallback: return null to use the default nodemailer-service sendEmail
  return null
}

/**
 * Send a single newsletter email using org-specific SMTP credentials from the database.
 * Falls back to the default Nodemailer (env-var) if no DB config is found.
 */
async function sendNewsletterEmail(options: {
  to: string
  subject: string
  html: string
  from: string
  replyTo?: string
  campaignId?: string
  organizationId?: string
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const { to, subject, html, from, replyTo, organizationId } = options

  try {
    const transporter = await getNewsletterTransporter(organizationId)
    
    if (transporter) {
      // Send via org-specific SMTP from DB
      const info = await transporter.sendMail({
        from,
        to,
        replyTo: replyTo || from,
        subject,
        html,
      })
      return { success: true, messageId: info.messageId }
    }

    // Fallback to default env-var Nodemailer
    return sendEmail({ to, subject, html, from, replyTo })
  } catch (error: any) {
    console.error("[email-service] Newsletter send error:", error.message)
    return { success: false, error: error.message }
  }
}

export interface TransactionalEmailOptions {
  to: string | string[]
  subject: string
  html: string
  from?: string
  replyTo?: string
  cc?: string | string[]
  bcc?: string | string[]
  attachments?: Array<{
    filename: string
    content: string
    contentType?: string
    encoding?: string
  }>
}

/**
 * Send a transactional email using the configured SMTP/nodemailer service.
 * This is used by the messaging app to send emails to customers.
 */
export async function sendTransactionalEmail(
  options: TransactionalEmailOptions
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const { to, subject, html, from, replyTo, cc, bcc, attachments } = options

  console.log("[email-service] Sending transactional email:", {
    to: typeof to === "string" ? to : to.join(", "),
    subject,
    from: from || "(default)",
    hasAttachments: attachments && attachments.length > 0,
  })

  // Map attachments to nodemailer format if present
  const nodemailerAttachments = attachments?.map((att) => ({
    filename: att.filename,
    content: att.content,
    contentType: att.contentType || "application/octet-stream",
    encoding: att.encoding || "base64",
  }))

  const emailOptions: EmailOptions = {
    to,
    subject,
    html,
    from,
    replyTo,
    cc,
    bcc,
    attachments: nodemailerAttachments,
  }

  const result = await sendEmail(emailOptions)

  if (result.success) {
    console.log("[email-service] Transactional email sent successfully:", {
      messageId: result.messageId,
      to,
    })
  } else {
    console.error("[email-service] Failed to send transactional email:", {
      error: result.error,
      to,
      subject,
    })
  }

  return result
}

/**
 * Re-export sendEmail for backward compatibility
 */
export { sendEmail } from "./nodemailer-service"

/**
 * Send authentication email (OTP for login/signup/reset)
 * Supports two calling conventions for backward compatibility
 */
export async function sendAuthEmail(
  emailOrOptions: string | { to: string; subject: string; html: string; text?: string },
  otp?: string,
  type?: "login" | "signup" | "reset"
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  // Handle object-based call (from signup route)
  if (typeof emailOrOptions === "object") {
    return sendEmail({
      to: emailOrOptions.to,
      subject: emailOrOptions.subject,
      html: emailOrOptions.html,
    })
  }

  // Handle positional arguments (from send-otp route)
  const email = emailOrOptions
  const typeLabels = {
    login: "Login",
    signup: "Sign Up",
    reset: "Password Reset",
  }
  const label = typeLabels[type || "login"]

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; background-color: #f5f5f5;">
      <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 8px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="margin: 0 0 24px; color: #1a1a1a;">Your ${label} Code</h2>
        <p style="color: #666; margin: 0 0 24px;">Use this verification code to complete your ${type || "login"}:</p>
        <div style="background: #f0f0f0; padding: 16px; border-radius: 8px; text-align: center; margin: 0 0 24px;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #1a1a1a;">${otp}</span>
        </div>
        <p style="color: #999; font-size: 14px; margin: 0;">This code expires in 10 minutes. If you didn't request this, please ignore this email.</p>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: `Your ${label} Verification Code: ${otp}`,
    html,
  })
}

/**
 * Personalize HTML template by replacing dynamic variables with actual recipient data.
 * Also injects self-hosted open tracking pixel and rewrites links for click tracking.
 * Supports: {{name}}, {{first_name}}, {{last_name}}, {{email}}, {{year}},
 *           {{subject}}, {{organization}}, {{unsubscribe_link}}, {{cta_link}}
 */
export function personalizeHtml(
  html: string,
  recipient: { email: string; name?: string },
  meta?: {
    subject?: string
    organizationName?: string
    campaignId?: string
    unsubscribeUrl?: string
    ctaLink?: string
    enableOpenTracking?: boolean
    enableClickTracking?: boolean
  }
): string {
  const fullName = recipient.name || recipient.email.split("@")[0]
  const nameParts = fullName.trim().split(/\s+/)
  const firstName = nameParts[0] || ""
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : ""
  const currentYear = new Date().getFullYear().toString()

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://cms.iferp.in"
  const unsubscribeLink = meta?.unsubscribeUrl
    || `${baseUrl}/api/admin/newsletter/unsubscribe?email=${encodeURIComponent(recipient.email)}&campaign=${encodeURIComponent(meta?.campaignId || "")}`

  let personalized = html
  personalized = personalized.replace(/\{\{name\}\}/gi, fullName)
  personalized = personalized.replace(/\{\{first_name\}\}/gi, firstName)
  personalized = personalized.replace(/\{\{last_name\}\}/gi, lastName)
  personalized = personalized.replace(/\{\{email\}\}/gi, recipient.email)
  personalized = personalized.replace(/\{\{year\}\}/gi, currentYear)
  personalized = personalized.replace(/\{\{subject\}\}/gi, meta?.subject || "")
  personalized = personalized.replace(/\{\{organization\}\}/gi, meta?.organizationName || "IFERP")
  personalized = personalized.replace(/\{\{unsubscribe_link\}\}/gi, unsubscribeLink)
  personalized = personalized.replace(/\{\{unsubscribe_url\}\}/gi, unsubscribeLink)
  personalized = personalized.replace(/\{\{cta_link\}\}/gi, meta?.ctaLink || "#")

  // Self-hosted click tracking: rewrite all <a href="..."> links through the tracking redirect
  // Skip unsubscribe links and mailto: links
  if (meta?.enableClickTracking !== false && meta?.campaignId) {
    personalized = personalized.replace(
      /<a\s([^>]*?)href=["'](https?:\/\/[^"']+)["']([^>]*?)>/gi,
      (match, before, url, after) => {
        // Don't track unsubscribe or mailto links
        if (url.includes("/unsubscribe") || url.startsWith("mailto:")) {
          return match
        }
        const trackUrl = `${baseUrl}/api/track/click?cid=${encodeURIComponent(meta.campaignId!)}&email=${encodeURIComponent(recipient.email)}&url=${encodeURIComponent(url)}`
        return `<a ${before}href="${trackUrl}"${after}>`
      }
    )
  }

  // Self-hosted open tracking: inject a 1x1 transparent pixel before </body>
  if (meta?.enableOpenTracking !== false && meta?.campaignId) {
    const trackPixelUrl = `${baseUrl}/api/track/open?cid=${encodeURIComponent(meta.campaignId)}&email=${encodeURIComponent(recipient.email)}`
    const trackPixel = `<img src="${trackPixelUrl}" width="1" height="1" style="display:none;border:0;" alt="" />`
    
    if (personalized.includes("</body>")) {
      personalized = personalized.replace("</body>", `${trackPixel}</body>`)
    } else {
      // If no </body> tag, append at the end
      personalized += trackPixel
    }
  }

  return personalized
}

/**
 * Send newsletter emails in bulk with per-recipient personalization
 */
export async function sendNewsletterBulk(options: {
  recipients: Array<{ email: string; name?: string }>
  subject: string
  htmlContent: string
  fromEmail: string
  fromName?: string
  replyTo?: string
  campaignId?: string
  organizationId?: string
}): Promise<{ sent: number; failed: number; errors: string[] }> {
  const { recipients, subject, htmlContent, fromEmail, fromName, replyTo, campaignId } = options
  
  let sent = 0
  let failed = 0
  const errors: string[] = []

  // Load tracking settings from DB
  let enableOpenTracking = true
  let enableClickTracking = true
  if (options.organizationId) {
    try {
      const configs = await sql`
        SELECT "enableOpenTracking", "enableClickTracking"
        FROM organization_email_configs
        WHERE "organizationId" = ${options.organizationId}
          AND purpose = 'newsletter'
        LIMIT 1
      `
      if (configs.length > 0) {
        enableOpenTracking = configs[0].enableOpenTracking ?? true
        enableClickTracking = configs[0].enableClickTracking ?? true
      }
    } catch (e) {
      console.error("[email-service] Failed to load tracking settings:", e)
    }
  }

  const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail

  for (const recipient of recipients) {
    try {
      // Personalize HTML for each recipient (includes tracking pixel + link rewriting)
      const personalizedContent = personalizeHtml(htmlContent, recipient, {
        subject,
        organizationName: "IFERP",
        campaignId,
        enableOpenTracking,
        enableClickTracking,
      })

      const result = await sendNewsletterEmail({
        to: recipient.email,
        subject,
        html: personalizedContent,
        from,
        replyTo: replyTo || fromEmail,
        campaignId,
        organizationId: options.organizationId,
      })

      if (result.success) {
        sent++
        // Mark as delivered immediately for SMTP (no delivery webhook like SendGrid)
        if (campaignId) {
          try {
            await sql`
              UPDATE newsletter_campaign_stats
              SET total_delivered = total_delivered + 1,
                  updated_at = NOW()
              WHERE campaign_id = ${campaignId}::uuid
            `
            await sql`
              INSERT INTO newsletter_email_events (campaign_id, email, event_type, created_at)
              VALUES (${campaignId}::uuid, ${recipient.email}, 'delivered', NOW())
            `
          } catch (e) {
            // Don't fail the send if stats update fails
          }
        }
      } else {
        failed++
        errors.push(`${recipient.email}: ${result.error}`)
      }
    } catch (error) {
      failed++
      errors.push(`${recipient.email}: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  console.log("[email-service] Newsletter bulk send complete:", { sent, failed, total: recipients.length })

  return { sent, failed, errors }
}

/**
 * Send reviewer invitation email
 */
export async function sendInvitationEmail(
  email: string,
  token: string,
  submissionId: string,
  tenantId: string
): Promise<{ success: boolean; error?: string }> {
  const reviewUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://cms.iferp.in"}/reviewer/invite?token=${token}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="margin: 0 0 24px; color: #1a1a1a;">You're Invited to Review a Submission</h2>
        <p style="color: #666; margin: 0 0 16px;">You have been invited to review a paper submission (ID: ${submissionId}).</p>
        <p style="color: #666; margin: 0 0 24px;">Click the button below to accept the invitation and start your review:</p>
        <a href="${reviewUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">Accept Invitation</a>
        <p style="color: #999; font-size: 14px; margin: 24px 0 0;">If you didn't expect this invitation, please ignore this email.</p>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: "Invitation to Review Paper Submission",
    html,
  })
}

/**
 * Send sales team member invitation email
 */
export async function sendSalesTeamInviteEmail(options: {
  email: string
  firstName: string
  otp: string
  organizationName: string
  messagingAccess?: boolean
  newsletterAccess?: boolean
  role?: string
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const { email, firstName, otp, organizationName, messagingAccess, newsletterAccess, role } = options

  const accessList = []
  if (messagingAccess) accessList.push("Messaging")
  if (newsletterAccess) accessList.push("Newsletter")
  const accessText = accessList.length > 0 ? accessList.join(" and ") : "the platform"

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="margin: 0 0 24px; color: #1a1a1a;">Welcome to ${organizationName}!</h2>
        <p style="color: #666; margin: 0 0 16px;">Hi ${firstName},</p>
        <p style="color: #666; margin: 0 0 16px;">You've been invited to join ${organizationName} as a ${role || "Sales Team Member"} with access to ${accessText}.</p>
        <p style="color: #666; margin: 0 0 24px;">Use this verification code to complete your account setup:</p>
        <div style="background: #f0f0f0; padding: 16px; border-radius: 8px; text-align: center; margin: 0 0 24px;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #1a1a1a;">${otp}</span>
        </div>
        <p style="color: #999; font-size: 14px; margin: 0;">This code expires in 24 hours. If you didn't expect this invitation, please ignore this email.</p>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: `You're invited to join ${organizationName}`,
    html,
  })
}

/**
 * Send admin invitation email for new organization
 */
export async function sendAdminInvitationEmail(options: {
  adminEmail: string
  adminFirstName: string
  adminLastName: string
  organizationName: string
  subdomain: string
  supportEmail?: string
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const { adminEmail, adminFirstName, adminLastName, organizationName, subdomain, supportEmail } = options

  const loginUrl = `https://${subdomain}.iferp.in/login`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; padding: 32px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="margin: 0 0 24px; color: #1a1a1a;">Welcome to ${organizationName}!</h2>
        <p style="color: #666; margin: 0 0 16px;">Hi ${adminFirstName} ${adminLastName},</p>
        <p style="color: #666; margin: 0 0 16px;">Your organization <strong>${organizationName}</strong> has been created on our Conference Management System.</p>
        <p style="color: #666; margin: 0 0 24px;">You have been assigned as the Administrator. Click the button below to log in and set up your organization:</p>
        <a href="${loginUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500;">Log In to Your Dashboard</a>
        <p style="color: #666; margin: 24px 0 16px;"><strong>Your Login Details:</strong></p>
        <ul style="color: #666; margin: 0 0 24px; padding-left: 20px;">
          <li>Email: ${adminEmail}</li>
          <li>Portal URL: ${loginUrl}</li>
        </ul>
        <p style="color: #999; font-size: 14px; margin: 0;">If you have any questions, please contact ${supportEmail || "support@iferp.in"}.</p>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: adminEmail,
    subject: `Welcome to ${organizationName} - Your Admin Account is Ready`,
    html,
  })
}
