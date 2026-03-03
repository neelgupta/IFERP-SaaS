// Database helper functions for common operations

import { prisma, DEMO_MODE } from "./db"

// ==================== USER HELPERS ====================

export async function findUserByEmail(email: string, organizationId?: string) {
  if (DEMO_MODE) return null
  if (organizationId) {
    return prisma.user.findUnique({
      where: { organizationId_email: { organizationId, email } },
    })
  }
  return prisma.user.findUnique({ where: { email } })
}

export async function findUserById(id: string, organizationId?: string) {
  if (DEMO_MODE) return null
  const where: any = { id }
  if (organizationId) where.organizationId = organizationId
  return prisma.user.findFirst({ where })
}

export async function createUser(data: any) {
  if (DEMO_MODE) throw new Error("Database not configured")
  return prisma.user.create({ data })
}

export async function updateUser(id: string, data: any, organizationId?: string) {
  if (DEMO_MODE) throw new Error("Database not configured")
  const where: any = { id }
  if (organizationId) {
    // Verify user belongs to organization
    const user = await prisma.user.findFirst({ where: { id, organizationId } })
    if (!user) throw new Error("User not found in organization")
  }
  return prisma.user.update({ where: { id }, data })
}

// ==================== SESSION HELPERS ====================

export async function createSession(userId: string, token: string, expiresAt: Date) {
  if (DEMO_MODE) throw new Error("Database not configured")
  return prisma.session.create({
    data: { userId, token, expiresAt },
  })
}

export async function findSessionByToken(token: string) {
  if (DEMO_MODE) return null
  return prisma.session.findUnique({
    where: { token },
    include: { user: true },
  })
}

export async function deleteSession(id: string) {
  if (DEMO_MODE) return
  return prisma.session.delete({ where: { id } })
}

export async function deleteSessionsByToken(token: string) {
  if (DEMO_MODE) return
  return prisma.session.deleteMany({ where: { token } })
}

// ==================== OTP HELPERS ====================

export async function createOTPCode(data: {
  email: string
  code: string
  type: string
  expiresAt: Date
  userId?: string
  organizationId?: string // Added organizationId
}) {
  if (DEMO_MODE) throw new Error("Database not configured")

  // Delete existing OTPs for this email/type
  await prisma.oTPCode.deleteMany({
    where: { email: data.email, type: data.type },
  })

  return prisma.oTPCode.create({ data })
}

export async function verifyOTPCode(email: string, code: string, type: string) {
  if (DEMO_MODE) return code === "123456" // Demo OTP

  const otp = await prisma.oTPCode.findFirst({
    where: {
      email,
      code,
      type,
      expiresAt: { gt: new Date() },
      usedAt: null,
    },
  })

  if (!otp) return false

  await prisma.oTPCode.update({
    where: { id: otp.id },
    data: { usedAt: new Date() },
  })

  return true
}

// ==================== SUBMISSION HELPERS ====================

export async function getSubmissionsByAuthor(authorId: string, organizationId?: string) {
  if (DEMO_MODE) return []
  const where: any = { authorId }
  if (organizationId) where.organizationId = organizationId

  return prisma.submission.findMany({
    where,
    include: {
      conference: true,
      track: true,
      coAuthors: true,
      files: true,
      reviews: {
        include: { reviewer: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getSubmissionById(id: string, organizationId?: string) {
  if (DEMO_MODE) return null
  const where: any = { id }
  if (organizationId) where.organizationId = organizationId

  return prisma.submission.findFirst({
    where,
    include: {
      conference: true,
      track: true,
      author: true,
      coAuthors: true,
      files: true,
      versions: true,
      reviews: {
        include: { reviewer: true },
      },
      revisionRequests: true,
    },
  })
}

export async function createSubmission(data: any) {
  if (DEMO_MODE) throw new Error("Database not configured")
  return prisma.submission.create({ data })
}

export async function updateSubmission(id: string, data: any, organizationId?: string) {
  if (DEMO_MODE) throw new Error("Database not configured")
  if (organizationId) {
    // Verify submission belongs to organization
    const submission = await prisma.submission.findFirst({ where: { id, organizationId } })
    if (!submission) throw new Error("Submission not found in organization")
  }
  return prisma.submission.update({ where: { id }, data })
}

// ==================== CONFERENCE HELPERS ====================

export async function getActiveConferences(organizationId?: string) {
  if (DEMO_MODE) return []
  const where: any = { isActive: true, isPublished: true }
  if (organizationId) where.organizationId = organizationId

  return prisma.conference.findMany({
    where,
    include: { tracks: true },
    orderBy: { startDate: "asc" },
  })
}

export async function getConferenceById(id: string, organizationId?: string) {
  if (DEMO_MODE) return null
  const where: any = { id }
  if (organizationId) where.organizationId = organizationId

  return prisma.conference.findFirst({
    where,
    include: {
      tracks: true,
      staff: { include: { user: true } },
    },
  })
}

// ==================== REVIEW HELPERS ====================

export async function getReviewsByReviewer(reviewerId: string, organizationId?: string) {
  if (DEMO_MODE) return []
  const where: any = { reviewerId }

  return prisma.review.findMany({
    where,
    include: {
      submission: {
        where: organizationId ? { organizationId } : undefined,
        include: {
          conference: true,
          track: true,
          author: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getReviewsBySubmission(submissionId: string, organizationId?: string) {
  if (DEMO_MODE) return []

  return prisma.review.findMany({
    where: { submissionId },
    include: {
      reviewer: organizationId ? { where: { organizationId } } : true,
    },
  })
}

export async function createReview(data: any) {
  if (DEMO_MODE) throw new Error("Database not configured")
  return prisma.review.create({ data })
}

export async function updateReview(id: string, data: any) {
  if (DEMO_MODE) throw new Error("Database not configured")
  return prisma.review.update({ where: { id }, data })
}

// ==================== NOTIFICATION HELPERS ====================

export async function createNotification(data: any) {
  if (DEMO_MODE) return null
  return prisma.notification.create({ data })
}

export async function getNotificationsByUser(userId: string, organizationId?: string) {
  if (DEMO_MODE) return []
  const where: any = { userId }
  if (organizationId) where.organizationId = organizationId

  return prisma.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  })
}

export async function markNotificationAsRead(id: string, organizationId?: string) {
  if (DEMO_MODE) return
  if (organizationId) {
    // Verify notification belongs to organization
    const notification = await prisma.notification.findFirst({ where: { id, organizationId } })
    if (!notification) throw new Error("Notification not found")
  }
  return prisma.notification.update({
    where: { id },
    data: { isRead: true, readAt: new Date() },
  })
}

// ==================== AUDIT LOG HELPERS ====================

export async function createAuditLog(data: {
  userId?: string
  organizationId?: string // Added organizationId
  action: string
  entityType: string
  entityId?: string
  oldData?: any
  newData?: any
  ipAddress?: string
  userAgent?: string
}) {
  if (DEMO_MODE) return null
  return prisma.auditLog.create({
    data: {
      ...data,
      oldData: data.oldData ? JSON.parse(JSON.stringify(data.oldData)) : undefined,
      newData: data.newData ? JSON.parse(JSON.stringify(data.newData)) : undefined,
    },
  })
}

// ==================== STATISTICS HELPERS ====================

export async function getDashboardStats(organizationId?: string) {
  if (DEMO_MODE) {
    return {
      totalUsers: 0,
      totalSubmissions: 0,
      totalConferences: 0,
      totalReviews: 0,
    }
  }

  const where = organizationId ? { organizationId } : {}

  const [totalUsers, totalSubmissions, totalConferences, totalReviews] = await Promise.all([
    prisma.user.count({ where }),
    prisma.submission.count({ where }),
    prisma.conference.count({ where }),
    prisma.review.count(),
  ])

  return { totalUsers, totalSubmissions, totalConferences, totalReviews }
}

export async function getSubmissionStats(organizationId?: string) {
  if (DEMO_MODE) return {}

  const where = organizationId ? { organizationId } : {}

  const stats = await prisma.submission.groupBy({
    by: ["status"],
    where,
    _count: { status: true },
  })

  return stats.reduce(
    (acc, s) => {
      acc[s.status] = s._count.status
      return acc
    },
    {} as Record<string, number>,
  )
}
