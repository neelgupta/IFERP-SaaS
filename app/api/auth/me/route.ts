import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth"

export async function GET() {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    return NextResponse.json({
      user: {
        id: session.id,
        email: session.email,
        firstName: session.firstName,
        lastName: session.lastName,
        roles: [session.role], // Convert single role to array for frontend compatibility
        isEmailVerified: session.isEmailVerified,
        isProfileComplete: session.isProfileComplete,
        country: session.organization?.slug,
      },
    })
  } catch (error) {
    console.error("Get session error:", error)
    return NextResponse.json({ error: "Failed to get session" }, { status: 500 })
  }
}
