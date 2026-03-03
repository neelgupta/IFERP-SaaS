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
    const studentId = searchParams.get("studentId") || session.id

    const [student, enrollmentsCount, publicationsCount, achievementsCount] = await Promise.all([
      prisma.student.findUnique({
        where: { id: studentId },
        include: {
          campusPartner: {
            select: { institutionName: true },
          },
        },
      }),
      prisma.courseEnrollment.count({
        where: { studentId, status: { in: ["ENROLLED", "IN_PROGRESS"] } },
      }),
      prisma.publicationAuthor.count({ where: { studentId } }),
      prisma.achievement.count({ where: { studentId } }),
    ])

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const enrollments = await prisma.courseEnrollment.findMany({
      where: { studentId },
      include: {
        course: {
          include: {
            faculty: {
              select: { name: true, email: true },
            },
          },
        },
      },
      orderBy: { enrollmentDate: "desc" },
      take: 5,
    })

    const recentAchievements = await prisma.achievement.findMany({
      where: { studentId },
      orderBy: { earnedAt: "desc" },
      take: 5,
    })

    return NextResponse.json({
      student,
      stats: {
        activeCourses: enrollmentsCount,
        publications: publicationsCount,
        achievements: achievementsCount,
      },
      recentEnrollments: enrollments,
      recentAchievements,
    })
  } catch (error) {
    console.error("[v0] student/dashboard GET error:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 })
  }
}
