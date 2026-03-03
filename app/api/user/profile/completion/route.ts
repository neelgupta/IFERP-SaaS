import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { calculateProfileCompletion, type UserProfileData } from "@/lib/profile-utils"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: {
        id: session.id,
        organizationId: session.organizationId,
      },
      include: {
        authorProfile: true,
        reviewerProfile: true,
        eventManagerProfile: true,
        editorialProfile: true,
        adminProfile: {
          select: {
            twoFactorEnabled: true,
            permissionsLevel: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const userData: UserProfileData = {
      firstName: user.firstName || undefined,
      lastName: user.lastName || undefined,
      email: user.email,
      phone: user.phone || undefined,
      country: user.country || undefined,
      avatarUrl: user.avatarUrl || undefined,
      role: user.role,
      authorProfile: user.authorProfile || undefined,
      reviewerProfile: user.reviewerProfile || undefined,
      eventManagerProfile: user.eventManagerProfile || undefined,
      editorialProfile: user.editorialProfile || undefined,
      adminProfile: user.adminProfile || undefined,
    }

    const completion = calculateProfileCompletion(userData)

    return NextResponse.json({
      completion,
      role: user.role,
    })
  } catch (error) {
    console.error("Get profile completion error:", error)
    return NextResponse.json({ error: "Failed to calculate profile completion" }, { status: 500 })
  }
}
