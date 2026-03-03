import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const facultyId = searchParams.get("facultyId")
    const campusPartnerId = searchParams.get("campusPartnerId")

    const courses = await prisma.course.findMany({
      where: {
        ...(facultyId && { facultyId }),
        ...(campusPartnerId && { campusPartnerId }),
      },
      include: {
        faculty: {
          select: { name: true, email: true, department: true },
        },
        _count: {
          select: { enrollments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(courses)
  } catch (error) {
    console.error("[v0] campus-partner/courses GET error:", error)
    return NextResponse.json({ error: "Failed to fetch courses" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { campusPartnerId, facultyId, courseCode, courseName, description, semester, credits, maxEnrollment } = body

    if (!campusPartnerId || !facultyId || !courseCode || !courseName) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 })
    }

    const course = await prisma.course.create({
      data: {
        campusPartnerId,
        facultyId,
        courseCode,
        courseName,
        description,
        semester,
        credits,
        maxEnrollment,
      },
    })

    return NextResponse.json(course)
  } catch (error) {
    console.error("[v0] campus-partner/courses POST error:", error)
    return NextResponse.json({ error: "Failed to create course" }, { status: 500 })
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
      return NextResponse.json({ error: "Course ID required" }, { status: 400 })
    }

    const course = await prisma.course.update({
      where: { id },
      data,
    })

    return NextResponse.json(course)
  } catch (error) {
    console.error("[v0] campus-partner/courses PUT error:", error)
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 })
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
      return NextResponse.json({ error: "Course ID required" }, { status: 400 })
    }

    await prisma.course.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] campus-partner/courses DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 })
  }
}
