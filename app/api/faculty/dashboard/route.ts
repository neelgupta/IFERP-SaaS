import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // In a real implementation, you'd get the facultyId from the session
    // For now, we'll use a query parameter
    const { searchParams } = new URL(request.url)
    const facultyId = searchParams.get("facultyId") || session.id

    const [faculty, coursesCount, studentsCount, publicationsCount, certificationsCount] = await Promise.all([
      prisma.faculty.findUnique({
        where: { id: facultyId },
        include: {
          campusPartner: {
            select: { institutionName: true },
          },
        },
      }),
      prisma.course.count({ where: { facultyId } }),
      prisma.courseEnrollment.count({
        where: { course: { facultyId } },
      }),
      prisma.publicationAuthor.count({ where: { facultyId } }),
      prisma.certification.count({ where: { facultyId } }),
    ])

    if (!faculty) {
      return NextResponse.json({ error: "Faculty not found" }, { status: 404 })
    }

    const recentCourses = await prisma.course.findMany({
      where: { facultyId },
      include: {
        _count: {
          select: { enrollments: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    })

    return NextResponse.json({
      faculty,
      stats: {
        courses: coursesCount,
        students: studentsCount,
        publications: publicationsCount,
        certifications: certificationsCount,
      },
      recentCourses,
    })
  } catch (error) {
    console.error("[v0] faculty/dashboard GET error:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 })
  }
}
