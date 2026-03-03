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

    if (!campusPartnerId) {
      return NextResponse.json({ error: "Campus Partner ID required" }, { status: 400 })
    }

    // Get counts
    const [facultyCount, studentCount, courseCount, publicationCount] = await Promise.all([
      prisma.faculty.count({ where: { campusPartnerId } }),
      prisma.student.count({ where: { campusPartnerId } }),
      prisma.course.count({ where: { campusPartnerId } }),
      prisma.publication.count({ where: { campusPartnerId } }),
    ])

    // Get active enrollments
    const enrollments = await prisma.courseEnrollment.count({
      where: {
        course: { campusPartnerId },
        status: { in: ["ENROLLED", "IN_PROGRESS"] },
      },
    })

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const recentActivity = {
      newFaculty: await prisma.faculty.count({
        where: { campusPartnerId, createdAt: { gte: thirtyDaysAgo } },
      }),
      newStudents: await prisma.student.count({
        where: { campusPartnerId, createdAt: { gte: thirtyDaysAgo } },
      }),
      newPublications: await prisma.publication.count({
        where: { campusPartnerId, createdAt: { gte: thirtyDaysAgo } },
      }),
    }

    // Get enrollment trend (last 6 months)
    const enrollmentTrend = await prisma.$queryRaw`
      SELECT 
        TO_CHAR(enrollment_date, 'Mon YYYY') as month,
        COUNT(*) as count
      FROM "CourseEnrollment" ce
      INNER JOIN "Course" c ON ce."courseId" = c.id
      WHERE c."campusPartnerId" = ${campusPartnerId}
        AND ce.enrollment_date >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(enrollment_date, 'Mon YYYY'), DATE_TRUNC('month', enrollment_date)
      ORDER BY DATE_TRUNC('month', enrollment_date)
    `

    // Get top performing students
    const topStudents = await prisma.student.findMany({
      where: { campusPartnerId },
      include: {
        _count: {
          select: {
            publications: true,
            achievements: true,
          },
        },
      },
      orderBy: {
        achievements: {
          _count: "desc",
        },
      },
      take: 10,
    })

    return NextResponse.json({
      overview: {
        faculty: facultyCount,
        students: studentCount,
        courses: courseCount,
        publications: publicationCount,
        activeEnrollments: enrollments,
      },
      recentActivity,
      enrollmentTrend,
      topStudents,
    })
  } catch (error) {
    console.error("[v0] campus-partner/analytics GET error:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
