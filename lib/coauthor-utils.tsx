/**
 * Co-Author Email Utilities
 * Handles differentiated email generation for existing vs new users
 */

interface SuggestedAction {
  text: string
  url?: string
  isPrimary?: boolean
}

interface CoAuthorEmailParams {
  coAuthorName: string
  role: string
  paperTitle: string
  conferenceName: string
  conferenceShortName?: string
  trackName: string
  primaryAuthorName: string
  isExistingUser: boolean
  inviteUrl: string
  loginUrl: string
  registerUrl: string
  suggestedActions: SuggestedAction[]
  submissionStatus: string
}

/**
 * Get suggested actions based on submission status and user type
 */
export function getSuggestedActions(
  submissionStatus: string,
  isExistingUser: boolean,
  role: string
): SuggestedAction[] {
  const actions: SuggestedAction[] = []

  // Primary action based on user type
  if (isExistingUser) {
    actions.push({
      text: "Login to track this paper",
      isPrimary: true,
    })
  } else {
    actions.push({
      text: "Create your author account",
      isPrimary: true,
    })
  }

  // Status-specific actions
  switch (submissionStatus?.toUpperCase()) {
    case "UNDER_REVIEW":
    case "SUBMITTED":
      actions.push({ text: "Track review progress in your dashboard" })
      break
    case "ACCEPTED":
      actions.push({ text: "Register for the conference" })
      if (role === "SECONDARY") {
        actions.push({ text: "Make payment for conference pass" })
      }
      break
    case "PUBLISHED":
      actions.push({ text: "Download your publication certificate" })
      break
    case "REVISION_REQUIRED":
      actions.push({ text: "View reviewer comments and feedback" })
      break
    default:
      actions.push({ text: "View paper status and updates" })
  }

  return actions
}

/**
 * Generate differentiated email HTML for co-authors
 */
export function generateCoAuthorEmail(params: CoAuthorEmailParams): string {
  const {
    coAuthorName,
    role,
    paperTitle,
    conferenceName,
    conferenceShortName,
    trackName,
    primaryAuthorName,
    isExistingUser,
    inviteUrl,
    loginUrl,
    registerUrl,
    suggestedActions,
    submissionStatus,
  } = params

  const roleDisplay = role === "SECONDARY" ? "Secondary Author" : "Co-Author"
  const primaryButtonUrl = isExistingUser ? loginUrl : registerUrl
  const primaryButtonText = isExistingUser ? "Go to Dashboard" : "Create Account"

  // Status badge color
  const statusColors: Record<string, { bg: string; text: string; label: string }> = {
    SUBMITTED: { bg: "#dbeafe", text: "#1e40af", label: "Submitted" },
    UNDER_REVIEW: { bg: "#fef3c7", text: "#92400e", label: "Under Review" },
    ACCEPTED: { bg: "#d1fae5", text: "#065f46", label: "Accepted" },
    PUBLISHED: { bg: "#e0e7ff", text: "#3730a3", label: "Published" },
    REVISION_REQUIRED: { bg: "#fee2e2", text: "#991b1b", label: "Revision Required" },
    REJECTED: { bg: "#fecaca", text: "#991b1b", label: "Rejected" },
  }
  const status = statusColors[submissionStatus?.toUpperCase()] || statusColors.SUBMITTED

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
      <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d4a6f 100%); padding: 32px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 22px; font-weight: 600;">
          ${isExistingUser ? "You've Been Added as Co-Author" : "Invitation to Join as Co-Author"}
        </h1>
        <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0 0; font-size: 14px;">
          ${conferenceShortName || conferenceName}
        </p>
      </div>
      
      <div style="background: white; padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
        <p style="margin: 0 0 20px 0;">Dear <strong>${coAuthorName}</strong>,</p>
        
        ${isExistingUser ? `
        <p style="margin: 0 0 20px 0;">
          <strong>${primaryAuthorName}</strong> has added you as a <strong>${roleDisplay}</strong> on a paper submission. 
          Since you already have an account with us, you can track this paper directly from your dashboard.
        </p>
        ` : `
        <p style="margin: 0 0 20px 0;">
          <strong>${primaryAuthorName}</strong> has added you as a <strong>${roleDisplay}</strong> on a paper submission. 
          Create your free author account to track the paper's progress, view reviewer comments, and download your certificate after publication.
        </p>
        `}
        
        <!-- Paper Details Card -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 24px 0;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b;">Paper Details</span>
            <span style="background: ${status.bg}; color: ${status.text}; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 20px;">${status.label}</span>
          </div>
          <h3 style="margin: 0 0 16px 0; color: #0f172a; font-size: 16px; line-height: 1.4;">${paperTitle}</h3>
          <table style="width: 100%; font-size: 14px;">
            <tr>
              <td style="color: #64748b; padding: 4px 0; width: 120px;">Conference:</td>
              <td style="color: #1f2937; padding: 4px 0;">${conferenceName}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 4px 0;">Track:</td>
              <td style="color: #1f2937; padding: 4px 0;">${trackName}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 4px 0;">Primary Author:</td>
              <td style="color: #1f2937; padding: 4px 0;">${primaryAuthorName}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 4px 0;">Your Role:</td>
              <td style="color: #1f2937; padding: 4px 0;"><strong>${roleDisplay}</strong></td>
            </tr>
          </table>
        </div>
        
        <!-- What You Can Do Section -->
        <div style="margin: 24px 0;">
          <p style="font-weight: 600; color: #0f172a; margin: 0 0 12px 0;">What you can do:</p>
          <ul style="margin: 0; padding: 0 0 0 20px; color: #4b5563;">
            ${suggestedActions.map(action => `<li style="margin: 6px 0;">${action.text}</li>`).join('')}
            ${role === "SECONDARY" ? `<li style="margin: 6px 0;">Make payment and receive conference pass (after acceptance)</li>` : ""}
            <li style="margin: 6px 0;">Download publication certificate</li>
          </ul>
        </div>
        
        <!-- CTA Button -->
        <div style="text-align: center; margin: 32px 0;">
          <a href="${primaryButtonUrl}" style="background: #1e3a5f; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block; font-size: 15px;">
            ${primaryButtonText}
          </a>
        </div>
        
        ${!isExistingUser ? `
        <!-- Alternative: Track via Token Link -->
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
          <p style="margin: 0 0 8px 0; color: #0369a1; font-size: 13px;">
            Don't want to create an account? You can still track your paper:
          </p>
          <a href="${inviteUrl}" style="color: #0284c7; font-size: 13px; text-decoration: underline;">
            Track paper without account
          </a>
        </div>
        ` : `
        <!-- Quick Access Link -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
          <p style="margin: 0; color: #166534; font-size: 13px;">
            Quick access link (no login required): 
            <a href="${inviteUrl}" style="color: #15803d; text-decoration: underline;">View paper status</a>
          </p>
        </div>
        `}
        
        ${role === "SECONDARY" ? `
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #047857; font-size: 13px;">
            <strong>Secondary Author Benefits:</strong> As a secondary author, you have the ability to make payment on behalf of the team and receive a conference pass after the paper is accepted.
          </p>
        </div>
        ` : ""}
        
        <p style="color: #6b7280; font-size: 13px; margin: 24px 0 0 0;">
          If you did not expect this invitation or believe this was sent in error, you can safely ignore this email.
        </p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 28px 0;">
        
        <p style="color: #9ca3af; font-size: 11px; text-align: center; margin: 0;">
          This is an automated message from IFERP Conference Management System.<br>
          Please do not reply to this email.
        </p>
      </div>
    </body>
    </html>
  `
}
