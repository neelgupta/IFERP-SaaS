import { type NextRequest, NextResponse } from "next/server"
import { prisma, DEMO_MODE } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

const DEMO_OTP = "123456"

const DEMO_CAMPUS_PARTNER_EMAILS = ["partner@university.edu", "faculty@demo.edu", "student@demo.edu"]

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    console.log("[v0] campus-partner/send-otp: Email:", email)

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    if (DEMO_MODE && DEMO_CAMPUS_PARTNER_EMAILS.includes(email.toLowerCase())) {
      console.log("[v0] campus-partner/send-otp: Demo account detected, bypassing database check")
      return NextResponse.json({
        message: "Verification code sent (Demo Mode - use 123456)",
        demo: true,
        otp: DEMO_OTP,
      })
    }

    const tenant = await getTenantFromRequest(request)

    // Check if campus partner exists and is active
    const partner = await prisma.campusPartner.findUnique({
      where: {
        organizationId_email: {
          organizationId: tenant.id,
          email: email.toLowerCase(),
        },
      },
    })

    if (!partner) {
      return NextResponse.json(
        { error: "No campus partner account found with this email. Please check your email or apply first." },
        { status: 404 },
      )
    }

    if (partner.status !== "ACTIVE" && partner.status !== "PENDING" && partner.status !== "APPROVED") {
      return NextResponse.json(
        { error: `Your account is ${partner.status.toLowerCase()}. Please contact support for assistance.` },
        { status: 403 },
      )
    }

    if (DEMO_MODE) {
      console.log("[v0] campus-partner/send-otp: Demo OTP:", DEMO_OTP)
      return NextResponse.json({
        message: "Verification code sent",
        demo: true,
        otp: DEMO_OTP,
      })
    }

    // TODO: Generate and send real OTP
    // const otp = await createOTP(email, "partner-login")
    // await sendOTPEmail(email, otp, tenant.id)

    return NextResponse.json({
      message: "Verification code sent to your email",
    })
  } catch (error) {
    console.error("[v0] campus-partner/send-otp: Error:", error)
    return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 })
  }
}
