// Re-export from nodemailer-service for backwards compatibility
export { sendEmail, getEmailTransporter, testEmailConnection } from "./nodemailer-service"
export type { EmailOptions } from "./nodemailer-service"

// Add sendOnboardingEmail function used by user invite routes
export async function sendOnboardingEmail({
  email,
  firstName,
  tempPassword,
  loginUrl,
}: {
  email: string
  firstName: string
  tempPassword: string
  loginUrl: string
}): Promise<{ success: boolean; error?: string }> {
  const { sendEmail } = await import("./nodemailer-service")
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to IFERP CMS</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to IFERP CMS</h1>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello <strong>${firstName}</strong>,</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
          Your account has been created on the IFERP Conference Management System. 
          Please use the following credentials to log in:
        </p>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0;"><strong>Email:</strong> ${email}</p>
          <p style="margin: 0;"><strong>Temporary Password:</strong> <code style="background: #e9ecef; padding: 2px 8px; border-radius: 4px; font-size: 14px;">${tempPassword}</code></p>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-bottom: 20px;">
          For security reasons, please change your password after your first login.
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${loginUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
            Login to Your Account
          </a>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
          If you did not expect this email, please ignore it or contact support.
        </p>
      </div>
      
      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>&copy; ${new Date().getFullYear()} IFERP. All rights reserved.</p>
      </div>
    </body>
    </html>
  `

  const result = await sendEmail({
    to: email,
    subject: "Welcome to IFERP CMS - Your Account Details",
    html,
  })

  return result
}
