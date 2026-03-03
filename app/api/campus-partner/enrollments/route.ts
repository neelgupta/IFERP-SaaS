import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { courseId, studentId } = body

    if (!courseId || !studentId) {
      return NextResponse.json({ error: "Course ID and Student ID required" }, { status: 400 })
    }

    // Check if already enrolled
    const existing = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_studentId: { courseId, studentId },
      },
    })

    if (existing) {
      return NextResponse.json({ error: "Student already enrolled in this course" }, { status: 400 })
    }

    const enrollment = await prisma.courseEnrollment.create({
      data: {
        courseId,
        studentId,
        status: "ENROLLED",
      },
    })

    return NextResponse.json(enrollment)
  } catch (error) {
    console.error("[v0] campus-partner/enrollments POST error:", error)
    return NextResponse.json({ error: "Failed to enroll student" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { id, status, progress, grade } = body

    if (!id) {
      return NextResponse.json({ error: "Enrollment ID required" }, { status: 400 })
    }

    const enrollment = await prisma.courseEnrollment.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(progress !== undefined && { progress }),
        ...(grade && { grade }),
      },
    })

    return NextResponse.json(enrollment)
  } catch (error) {
    console.error("[v0] campus-partner/enrollments PUT error:", error)
    return NextResponse.json({ error: "Failed to update enrollment" }, { status: 500 })
  }
}
