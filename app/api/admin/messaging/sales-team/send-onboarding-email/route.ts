import { type NextRequest, NextResponse } from "next/server"
import { sendEmail } from "@/lib/email-service"
import { getTenantContext } from "@/lib/tenant-context"

interface SendOnboardingEmailRequest {
  name: string
  email: string
  role: string
  messagingAccess: boolean
  newsletterAccess: boolean
}

const DEMO_MODE = true

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] send-onboarding-email: Route handler called")

    let tenantId = "default-org-id"
    try {
      const tenant = await getTenantContext()
      tenantId = tenant.id || "default-org-id"
    } catch (error) {
      if (!DEMO_MODE) throw error
      console.log("[v0] send-onboarding-email: Using demo mode")
    }

    const body: SendOnboardingEmailRequest = await request.json()
    const { name, email, role, messagingAccess, newsletterAccess } = body

    if (!email || !name) {
      console.log("[v0] send-onboarding-email: Missing required fields")
      return NextResponse.json({ error: "Email and name are required" }, { status: 400 })
    }

    console.log("[v0] send-onboarding-email: Sending to", email)

    if (DEMO_MODE) {
      console.log("[v0] send-onboarding-email: Demo mode - skipping actual email send")
      const features = []
      if (messagingAccess) features.push("Messaging App")
      if (newsletterAccess) features.push("Newsletter Management")

      return NextResponse.json(
        {
          message: "Onboarding email would be sent (demo mode)",
          preview: {
            to: email,
            name,
            role: role === "SALES_MANAGER" ? "Sales Manager" : "Sales Executive",
            features: features.join(" and "),
            messagingAccess,
            newsletterAccess,
          },
        },
        { status: 200 },
      )
    }

    await sendEmail({
      to: email,
      subject: `Welcome to ${process.env.NEXT_PUBLIC_APP_NAME || "CMS"} - Sales Team Onboarding`,
      template: "sales-team-onboarding",
      data: {
        name,
        role: role === "SALES_MANAGER" ? "Sales Manager" : "Sales Executive",
        messagingAccess,
        newsletterAccess,
        loginUrl: `${process.env.NEXT_PUBLIC_APP_URL}/login`,
        appName: process.env.NEXT_PUBLIC_APP_NAME || "CMS",
        features: "", // Features list is built in the template
      },
      organizationId: tenantId,
    })

    console.log("[v0] send-onboarding-email: Email sent successfully")
    return NextResponse.json({ message: "Onboarding email sent successfully" }, { status: 200 })
  } catch (error) {
    console.error("[v0] send-onboarding-email: Error:", error)
    return NextResponse.json({ error: "Failed to send onboarding email" }, { status: 500 })
  }
}
