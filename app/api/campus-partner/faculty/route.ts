import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)
    const { searchParams } = new URL(request.url)
    const campusPartnerId = searchParams.get("campusPartnerId")
    const search = searchParams.get("search") || ""

    if (!campusPartnerId) {
      return NextResponse.json({ error: "Campus Partner ID required" }, { status: 400 })
    }

    const faculty = await prisma.faculty.findMany({
      where: {
        campusPartnerId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { department: { contains: search, mode: "insensitive" } },
          ],
        }),
      },
      include: {
        _count: {
          select: {
            courses: true,
            publications: true,
            certifications: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(faculty)
  } catch (error) {
    console.error("[v0] campus-partner/faculty GET error:", error)
    return NextResponse.json({ error: "Failed to fetch faculty" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const {
      campusPartnerId,
      name,
      email,
      phone,
      department,
      designation,
      researchInterests,
      qualifications,
      experience,
    } = body

    if (!campusPartnerId || !name || !email) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 })
    }

    // Check if email already exists for this campus partner
    const existing = await prisma.faculty.findUnique({
      where: {
        campusPartnerId_email: {
          campusPartnerId,
          email: email.toLowerCase(),
        },
      },
    })

    if (existing) {
      return NextResponse.json({ error: "Faculty with this email already exists" }, { status: 400 })
    }

    const faculty = await prisma.faculty.create({
      data: {
        campusPartnerId,
        name,
        email: email.toLowerCase(),
        phone,
        department,
        designation,
        researchInterests: researchInterests || [],
        qualifications: qualifications || [],
        experience,
      },
    })

    return NextResponse.json(faculty)
  } catch (error) {
    console.error("[v0] campus-partner/faculty POST error:", error)
    return NextResponse.json({ error: "Failed to create faculty" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { id, ...data } = body

    if (!id) {
      return NextResponse.json({ error: "Faculty ID required" }, { status: 400 })
    }

    const faculty = await prisma.faculty.update({
      where: { id },
      data,
    })

    return NextResponse.json(faculty)
  } catch (error) {
    console.error("[v0] campus-partner/faculty PUT error:", error)
    return NextResponse.json({ error: "Failed to update faculty" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Faculty ID required" }, { status: 400 })
    }

    await prisma.faculty.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] campus-partner/faculty DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete faculty" }, { status: 500 })
  }
}
