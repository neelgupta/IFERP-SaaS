// Email template generator
export function generateEmailTemplate({
  template,
  variables,
  organization,
}: {
  template: string
  variables: Record<string, any>
  organization: {
    brandName: string
    logoUrl?: string
    primaryColor?: string
    websiteUrl: string
    contactEmail?: string
  }
}): string {
  // Base styles
  const baseStyles = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
    line-height: 1.5;
    color: #333333;
  `

  const containerStyles = `
    max-width: 600px;
    margin: 0 auto;
    background-color: #ffffff;
    padding: 40px 20px;
  `

  const headerStyles = `
    text-align: center;
    margin-bottom: 30px;
  `

  const titleStyles = `
    font-size: 28px;
    font-weight: bold;
    color: #000000;
    margin: 20px 0;
  `

  const bodyStyles = `
    font-size: 16px;
    color: #555555;
    margin: 15px 0;
  `

  const otpBoxStyles = `
    background-color: #f5f5f5;
    border: 2px solid ${organization.primaryColor || "#3b82f6"};
    border-radius: 8px;
    padding: 20px;
    text-align: center;
    margin: 30px 0;
  `

  const otpCodeStyles = `
    font-size: 48px;
    font-weight: bold;
    letter-spacing: 8px;
    color: ${organization.primaryColor || "#3b82f6"};
    font-family: 'Courier New', monospace;
  `

  const buttonStyles = `
    display: inline-block;
    background-color: ${organization.primaryColor || "#3b82f6"};
    color: #ffffff;
    padding: 12px 30px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: bold;
    margin: 20px 0;
    text-align: center;
  `

  const footerStyles = `
    text-align: center;
    font-size: 12px;
    color: #999999;
    margin-top: 40px;
    border-top: 1px solid #eeeeee;
    padding-top: 20px;
  `

  if (template === "admin-invitation") {
    const { firstName, lastName, organizationName, subdomain, loginUrl, supportEmail } = variables

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="${baseStyles}">
        <div style="${containerStyles}">
          <div style="${headerStyles}">
            <h1 style="${titleStyles}">Welcome to ${organizationName}</h1>
            <p style="color: #666666; font-size: 14px;">You've been appointed as the Organization Administrator</p>
          </div>

          <div>
            <p style="${bodyStyles}">Hi ${firstName} ${lastName},</p>

            <p style="${bodyStyles}">
              Congratulations! Your organization <strong>${organizationName}</strong> has been set up on our platform, 
              and you have been assigned as the Organization Administrator.
            </p>

            <p style="${bodyStyles}"><strong>Your Organization Details:</strong></p>
            <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666666;">Organization:</td>
                  <td style="padding: 8px 0; font-weight: bold;">${organizationName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666666;">Your Dashboard URL:</td>
                  <td style="padding: 8px 0; font-weight: bold;">
                    <a href="${loginUrl}" style="color: ${organization.primaryColor || "#3b82f6"}; text-decoration: none;">${loginUrl}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666666;">Your Role:</td>
                  <td style="padding: 8px 0; font-weight: bold;">Organization Administrator</td>
                </tr>
              </table>
            </div>

            <p style="${bodyStyles}"><strong>How to Login:</strong></p>
            <ol style="margin: 10px 0; padding-left: 20px; color: #555555;">
              <li style="margin: 8px 0;">Click the button below to go to your login page</li>
              <li style="margin: 8px 0;">Enter your email address: <strong>${variables.adminEmail}</strong></li>
              <li style="margin: 8px 0;">You'll receive a One-Time Password (OTP) via email</li>
              <li style="margin: 8px 0;">Enter the OTP to securely access your dashboard</li>
            </ol>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${loginUrl}" style="${buttonStyles}">Go to Login Page</a>
            </div>

            <p style="${bodyStyles}"><strong>As an Organization Administrator, you can:</strong></p>
            <ul style="margin: 10px 0; padding-left: 20px; color: #555555;">
              <li style="margin: 5px 0;">Manage conferences and events</li>
              <li style="margin: 5px 0;">Review paper submissions</li>
              <li style="margin: 5px 0;">Assign reviewers and manage the review process</li>
              <li style="margin: 5px 0;">Configure organization settings</li>
              <li style="margin: 5px 0;">Manage billing and subscriptions</li>
              <li style="margin: 5px 0;">Add team members and manage permissions</li>
            </ul>

            <p style="${bodyStyles}">
              If you have any questions or need assistance, please contact us at 
              <a href="mailto:${supportEmail || organization.contactEmail || "support@iferp.ai"}" style="color: ${organization.primaryColor || "#3b82f6"}; text-decoration: none;">
                ${supportEmail || organization.contactEmail || "support@iferp.ai"}
              </a>
            </p>

            <p style="${bodyStyles}">
              Best regards,<br/>
              The ${organization.brandName} Team
            </p>
          </div>

          <div style="${footerStyles}">
            <p style="margin: 0;">© ${new Date().getFullYear()} ${organization.brandName}. All rights reserved.</p>
            <p style="margin: 5px 0 0 0;">
              <a href="${organization.websiteUrl}" style="color: #999999; text-decoration: none;">Visit our website</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  if (template === "sales-team-onboarding") {
    const { firstName, otp, messagingAccess, newsletterAccess, role, loginUrl } = variables

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="${baseStyles}">
        <div style="${containerStyles}">
          <div style="${headerStyles}">
            <h1 style="${titleStyles}">Welcome to ${organization.brandName} Sales Team</h1>
          </div>

          <div>
            <p style="${bodyStyles}">Hi ${firstName},</p>

            <p style="${bodyStyles}">
              You've been added to the ${organization.brandName} Sales Team! We're excited to have you on board.
            </p>

            <p style="${bodyStyles}"><strong>Your Access:</strong></p>
            <ul style="margin: 10px 0; padding-left: 20px;">
              ${messagingAccess ? '<li style="margin: 5px 0;">Messaging App - Send and manage messages</li>' : ""}
              ${newsletterAccess ? '<li style="margin: 5px 0;">Newsletter - Create and send campaigns</li>' : ""}
            </ul>
            ${role ? `<p style="${bodyStyles}"><strong>Role:</strong> ${role}</p>` : ""}

            <p style="${bodyStyles}"><strong>Sign In with Your Verification Code:</strong></p>

            <div style="${otpBoxStyles}">
              <p style="margin: 0 0 10px 0; color: #666666; font-size: 14px;">Your verification code is:</p>
              <div style="${otpCodeStyles}">${otp}</div>
              <p style="margin: 10px 0 0 0; color: #999999; font-size: 12px;">This code expires in 10 minutes</p>
            </div>

            <p style="${bodyStyles}">
              <a href="${loginUrl}" style="${buttonStyles}">Sign In to ${organization.brandName}</a>
            </p>

            <p style="${bodyStyles}">Or enter this code manually on the login page:</p>
            <p style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid ${organization.primaryColor || "#3b82f6"}; font-family: 'Courier New', monospace; font-size: 18px; font-weight: bold; margin: 15px 0;">
              ${otp}
            </p>

            <p style="${bodyStyles}">
              <strong>Next Steps:</strong>
            </p>
            <ol style="margin: 10px 0; padding-left: 20px;">
              <li style="margin: 5px 0;">Click the button above or enter the code on the login page</li>
              <li style="margin: 5px 0;">You'll be automatically logged in to your sales team dashboard</li>
              <li style="margin: 5px 0;">Start using your messaging and newsletter features right away</li>
            </ol>

            <p style="${bodyStyles}">
              If you didn't request this invitation or have any questions, please contact us at 
              <a href="mailto:${organization.contactEmail || "support@example.com"}" style="color: ${organization.primaryColor || "#3b82f6"}; text-decoration: none;">
                ${organization.contactEmail || "support@example.com"}
              </a>
            </p>

            <p style="${bodyStyles}">
              Best regards,<br/>
              The ${organization.brandName} Team
            </p>
          </div>

          <div style="${footerStyles}">
            <p style="margin: 0;">© ${new Date().getFullYear()} ${organization.brandName}. All rights reserved.</p>
            <p style="margin: 5px 0 0 0;">
              <a href="${organization.websiteUrl}" style="color: #999999; text-decoration: none;">Visit our website</a>
            </p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  // Default OTP verification template
  if (template === "otp-verification") {
    const { otp, expiresIn } = variables

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="${baseStyles}">
        <div style="${containerStyles}">
          <div style="${headerStyles}">
            <h1 style="${titleStyles}">Your Verification Code</h1>
          </div>

          <div>
            <p style="${bodyStyles}">
              Your verification code is below. This code will expire in ${expiresIn}.
            </p>

            <div style="${otpBoxStyles}">
              <div style="${otpCodeStyles}">${otp}</div>
            </div>

            <p style="${bodyStyles}">
              If you didn't request this code, you can safely ignore this email.
            </p>
          </div>

          <div style="${footerStyles}">
            <p style="margin: 0;">© ${new Date().getFullYear()} ${organization.brandName}. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  // Default/fallback template
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
    </head>
    <body style="${baseStyles}">
      <div style="${containerStyles}">
        <p style="${bodyStyles}">Hello,</p>
        <p style="${bodyStyles}">${variables.message || "Check your email."}</p>
        <div style="${footerStyles}">
          <p>© ${new Date().getFullYear()} ${organization.brandName}</p>
        </div>
      </div>
    </body>
    </html>
  `
}
