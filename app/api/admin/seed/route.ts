import { type NextRequest, NextResponse } from "next/server"
import { getSession, hasRole, hashPassword } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getTenantFromRequest } from "@/lib/api-helpers"

const SAMPLE_TITLES = [
  "Machine Learning Approaches for Natural Language Processing",
  "Deep Neural Networks in Computer Vision Applications",
  "Blockchain Technology for Secure Data Management",
  "Internet of Things: Challenges and Opportunities",
  "Cloud Computing Architecture for Enterprise Systems",
  "Artificial Intelligence in Healthcare Diagnostics",
  "Cybersecurity Frameworks for Modern Organizations",
  "Big Data Analytics in Business Intelligence",
  "Quantum Computing: Current State and Future Prospects",
  "Edge Computing for Real-time Data Processing",
]

const SAMPLE_ABSTRACTS = [
  "This paper presents a comprehensive study on the application of machine learning techniques in various domains. We explore novel approaches and demonstrate their effectiveness through extensive experiments.",
  "In this research, we investigate the challenges and propose innovative solutions for modern computing systems. Our findings contribute to the advancement of the field.",
  "We present a novel framework that addresses key challenges in the domain. Experimental results show significant improvements over existing approaches.",
]

const SAMPLE_KEYWORDS = [
  ["machine learning", "deep learning", "neural networks"],
  ["computer vision", "image processing", "pattern recognition"],
  ["blockchain", "distributed systems", "security"],
  ["IoT", "sensors", "embedded systems"],
  ["cloud computing", "virtualization", "scalability"],
]

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const tenant = await getTenantFromRequest(request)

    const { type, config } = await request.json()

    if (type === "quick") {
      await runQuickSeed(tenant.id)
    } else if (type === "advanced" && config) {
      await runAdvancedSeed(config, tenant.id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Seed error:", error)
    return NextResponse.json({ error: "Seeding failed" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const session = await getSession()

    if (!session || !hasRole(session, "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const organizationId = session.organizationId

    // Delete in order to respect foreign key constraints
    await prisma.auditLog.deleteMany({ where: { organizationId } })
    await prisma.notification.deleteMany({ where: { organizationId } })
    await prisma.certificate.deleteMany({ where: { organizationId } })
    await prisma.payment.deleteMany({ where: { organizationId } })
    await prisma.conferenceTicket.deleteMany({ where: { organizationId } })
    await prisma.sessionSlot.deleteMany({ where: { session: { organizationId } } })
    await prisma.conferenceSession.deleteMany({ where: { organizationId } })
    await prisma.revisionRequest.deleteMany({ where: { submission: { organizationId } } })
    await prisma.reviewerInvitation.deleteMany({ where: { organizationId } })
    await prisma.review.deleteMany({ where: { submission: { organizationId } } })
    await prisma.plagiarismReport.deleteMany({ where: { submission: { organizationId } } })
    await prisma.coAuthor.deleteMany({ where: { submission: { organizationId } } })
    await prisma.submissionFile.deleteMany({ where: { submission: { organizationId } } })
    await prisma.submissionVersion.deleteMany({ where: { submission: { organizationId } } })
    await prisma.submission.deleteMany({ where: { organizationId } })
    await prisma.track.deleteMany({ where: { conference: { organizationId } } })
    await prisma.conferenceStaff.deleteMany({ where: { conference: { organizationId } } })
    await prisma.conference.deleteMany({ where: { organizationId } })
    await prisma.reviewerProfile.deleteMany({ where: { user: { organizationId } } })
    await prisma.oTPCode.deleteMany({ where: { organizationId } })
    await prisma.session.deleteMany({ where: { user: { organizationId } } })
    // Keep admin user
    await prisma.user.deleteMany({
      where: {
        organizationId,
        NOT: { roles: { has: "ADMIN" } },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Clear data error:", error)
    return NextResponse.json({ error: "Failed to clear data" }, { status: 500 })
  }
}

async function runQuickSeed(organizationId: string) {
  const passwordHash = await hashPassword("password123")

  const users = await Promise.all([
    // Authors
    ...Array.from({ length: 5 }, (_, i) =>
      prisma.user.create({
        data: {
          organizationId,
          email: `author${i + 1}@example.com`,
          passwordHash,
          firstName: `Author`,
          lastName: `${i + 1}`,
          roles: ["AUTHOR"],
          isEmailVerified: true,
          affiliation: "University of Technology",
          country: "USA",
        },
      }),
    ),
    // Reviewers
    ...Array.from({ length: 4 }, (_, i) =>
      prisma.user.create({
        data: {
          organizationId,
          email: `reviewer${i + 1}@example.com`,
          passwordHash,
          firstName: `Reviewer`,
          lastName: `${i + 1}`,
          roles: ["REVIEWER"],
          isEmailVerified: true,
          affiliation: "Research Institute",
          country: "UK",
          reviewerProfile: {
            create: {
              expertise: SAMPLE_KEYWORDS[i % SAMPLE_KEYWORDS.length],
              keywords: SAMPLE_KEYWORDS[(i + 1) % SAMPLE_KEYWORDS.length],
              maxAssignments: 5,
              isAvailable: true,
            },
          },
        },
      }),
    ),
  ])

  const conference = await prisma.conference.create({
    data: {
      organizationId,
      name: "International Conference on Computer Science 2025",
      shortName: "ICCS 2025",
      description: "A premier conference for computer science research",
      venue: "Convention Center",
      city: "San Francisco",
      country: "USA",
      startDate: new Date("2025-06-15"),
      endDate: new Date("2025-06-18"),
      submissionDeadline: new Date("2025-03-01"),
      reviewDeadline: new Date("2025-04-15"),
      cameraReadyDeadline: new Date("2025-05-15"),
      isActive: true,
      isPublished: true,
      tracks: {
        create: [
          { name: "Artificial Intelligence", sortOrder: 1 },
          { name: "Computer Vision", sortOrder: 2 },
          { name: "Cybersecurity", sortOrder: 3 },
        ],
      },
    },
    include: { tracks: true },
  })

  // Create submissions
  const authors = users.filter((u) => u.roles.includes("AUTHOR"))
  const reviewers = users.filter((u) => u.roles.includes("REVIEWER"))

  for (let i = 0; i < 10; i++) {
    const author = authors[i % authors.length]
    const track = conference.tracks[i % conference.tracks.length]

    const submission = await prisma.submission.create({
      data: {
        organizationId,
        conferenceId: conference.id,
        trackId: track.id,
        authorId: author.id,
        title: SAMPLE_TITLES[i],
        abstract: SAMPLE_ABSTRACTS[i % SAMPLE_ABSTRACTS.length],
        keywords: SAMPLE_KEYWORDS[i % SAMPLE_KEYWORDS.length],
        type: "FULL_PAPER",
        status: i < 3 ? "SUBMITTED" : i < 6 ? "UNDER_REVIEW" : "ACCEPTED",
        submittedAt: new Date(),
      },
    })

    // Assign reviewers
    if (submission.status !== "SUBMITTED") {
      for (let j = 0; j < 2; j++) {
        const reviewer = reviewers[(i + j) % reviewers.length]
        await prisma.review.create({
          data: {
            submissionId: submission.id,
            reviewerId: reviewer.id,
            status: submission.status === "ACCEPTED" ? "COMPLETED" : "IN_PROGRESS",
            originality: Math.floor(Math.random() * 2) + 3,
            contribution: Math.floor(Math.random() * 2) + 3,
            technicalQuality: Math.floor(Math.random() * 2) + 3,
            clarity: Math.floor(Math.random() * 2) + 3,
            depthOfResearch: Math.floor(Math.random() * 2) + 3,
            overallScore: 3.5,
            strengths: "Well-written paper with clear contributions.",
            weaknesses: "Some minor issues with experimental setup.",
            suggestions: "Consider adding more baseline comparisons.",
            recommendation: "accept",
            confidenceLevel: 4,
            deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            submittedAt: submission.status === "ACCEPTED" ? new Date() : null,
          },
        })
      }
    }
  }
}

async function runAdvancedSeed(config: any, organizationId: string) {
  await runQuickSeed(organizationId)
}
