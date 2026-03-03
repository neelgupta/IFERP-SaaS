import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hashPassword, createSession } from "@/lib/auth"

interface AcceptInvitationRequest {
  password: string
  confirmPassword: string
}

export async function POST(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")
    const body: AcceptInvitationRequest = await request.json()

    if (!token) {
      return NextResponse.json({ error: "Invalid or missing token" }, { status: 400 })
    }

    if (!body.password || !body.confirmPassword) {
      return NextResponse.json({ error: "Password and confirmation required" }, { status: 400 })
    }

    if (body.password !== body.confirmPassword) {
      return NextResponse.json({ error: "Passwords do not match" }, { status: 400 })
    }

    if (body.password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 })
    }

    console.log("[v0] accept-invitation: Looking for token", token)

    const user = await prisma.user.findUnique({
      where: { invitationToken: token },
    })

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 })
    }

    if (!user.invitationExpiresAt || user.invitationExpiresAt < new Date()) {
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 })
    }

    const hashedPassword = await hashPassword(body.password)

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashedPassword,
        invitationAcceptedAt: new Date(),
        invitationToken: null,
        invitationExpiresAt: null,
        isActive: true,
        emailVerified: new Date(),
        passwordSetAt: new Date(),
      },
    })

    console.log("[v0] accept-invitation: User activated", updatedUser.id)

    // Create session for immediate login
    await createSession(updatedUser.id, updatedUser.organizationId)

    return NextResponse.json({
      message: "Invitation accepted successfully",
      redirectUrl: "/admin/messaging",
    })
  } catch (error) {
    console.error("[v0] Error accepting invitation:", error)
    return NextResponse.json({ error: "Failed to accept invitation" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")

    if (!token) {
      return NextResponse.json({ error: "Invalid or missing token" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { invitationToken: token },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        invitationExpiresAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 })
    }

    if (!user.invitationExpiresAt || user.invitationExpiresAt < new Date()) {
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 })
    }

    return NextResponse.json({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    })
  } catch (error) {
    console.error("[v0] Error verifying invitation:", error)
    return NextResponse.json({ error: "Failed to verify invitation" }, { status: 500 })
  }
}
