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
    const campusPartnerId = searchParams.get("campusPartnerId")
    const search = searchParams.get("search") || ""

    if (!campusPartnerId) {
      return NextResponse.json({ error: "Campus Partner ID required" }, { status: 400 })
    }

    const students = await prisma.student.findMany({
      where: {
        campusPartnerId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { program: { contains: search, mode: "insensitive" } },
            { studentId: { contains: search, mode: "insensitive" } },
          ],
        }),
      },
      include: {
        _count: {
          select: {
            courses: true,
            publications: true,
            achievements: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(students)
  } catch (error) {
    console.error("[v0] campus-partner/students GET error:", error)
    return NextResponse.json({ error: "Failed to fetch students" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { campusPartnerId, name, email, phone, program, yearOfStudy, studentId, bulk, students: bulkStudents } = body

    // Handle bulk upload
    if (bulk && bulkStudents && Array.isArray(bulkStudents)) {
      const created = await prisma.student.createMany({
        data: bulkStudents.map((s: any) => ({
          campusPartnerId,
          name: s.name,
          email: s.email.toLowerCase(),
          phone: s.phone,
          program: s.program,
          yearOfStudy: s.yearOfStudy,
          studentId: s.studentId,
        })),
        skipDuplicates: true,
      })

      return NextResponse.json({ count: created.count })
    }

    // Single student creation
    if (!campusPartnerId || !name || !email) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 })
    }

    const existing = await prisma.student.findUnique({
      where: {
        campusPartnerId_email: {
          campusPartnerId,
          email: email.toLowerCase(),
        },
      },
    })

    if (existing) {
      return NextResponse.json({ error: "Student with this email already exists" }, { status: 400 })
    }

    const student = await prisma.student.create({
      data: {
        campusPartnerId,
        name,
        email: email.toLowerCase(),
        phone,
        program,
        yearOfStudy,
        studentId,
      },
    })

    return NextResponse.json(student)
  } catch (error) {
    console.error("[v0] campus-partner/students POST error:", error)
    return NextResponse.json({ error: "Failed to create student(s)" }, { status: 500 })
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
      return NextResponse.json({ error: "Student ID required" }, { status: 400 })
    }

    const student = await prisma.student.update({
      where: { id },
      data,
    })

    return NextResponse.json(student)
  } catch (error) {
    console.error("[v0] campus-partner/students PUT error:", error)
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 })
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
      return NextResponse.json({ error: "Student ID required" }, { status: 400 })
    }

    await prisma.student.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] campus-partner/students DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete student" }, { status: 500 })
  }
}
