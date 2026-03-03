import { prisma } from "./db"

// Check for upcoming deadlines and send reminders per organization
export async function checkUpcomingDeadlines(organizationId?: string) {
  console.log("[Cron] Checking upcoming deadlines...")

  const threeDaysFromNow = new Date()
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3)

  const where: any = {
    OR: [
      { submissionDeadline: { gte: new Date(), lte: threeDaysFromNow } },
      { registrationDeadline: { gte: new Date(), lte: threeDaysFromNow } },
      { cameraReadyDeadline: { gte: new Date(), lte: threeDaysFromNow } },
    ],
  }

  if (organizationId) {
    where.organizationId = organizationId
  }

  const conferences = await prisma.conference.findMany({
    where,
    include: {
      organization: true,
    },
  })

  console.log(`[Cron] Found ${conferences.length} conferences with upcoming deadlines`)
  return { checked: true, count: conferences.length, conferences }
}

// Check for overdue reviews per organization
export async function checkOverdueReviews(organizationId?: string) {
  console.log("[Cron] Checking overdue reviews...")

  const where: any = {
    deadline: { lt: new Date() },
    completedAt: null,
  }

  if (organizationId) {
    where.submission = {
      organizationId,
    }
  }

  const overdueReviews = await prisma.reviewAssignment.findMany({
    where,
    include: {
      reviewer: true,
      submission: {
        include: {
          conference: true,
          organization: true,
        },
      },
    },
  })

  console.log(`[Cron] Found ${overdueReviews.length} overdue reviews`)
  return { checked: true, count: overdueReviews.length, reviews: overdueReviews }
}

// Expire old reviewer invitations per organization
export async function expireInvitations(organizationId?: string) {
  console.log("[Cron] Expiring old invitations...")

  const where: any = {
    expiresAt: { lt: new Date() },
    status: "PENDING",
  }

  if (organizationId) {
    where.submission = {
      organizationId,
    }
  }

  const result = await prisma.reviewerInvitation.updateMany({
    where,
    data: {
      status: "EXPIRED",
    },
  })

  console.log(`[Cron] Expired ${result.count} invitations`)
  return { expired: result.count }
}

// Clean up old sessions (global operation)
export async function cleanupSessions() {
  console.log("[Cron] Cleaning up expired sessions...")

  const result = await prisma.session.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  })

  console.log(`[Cron] Cleaned ${result.count} expired sessions`)
  return { cleaned: result.count }
}

// Send scheduled email reminders (can be scoped per organization)
export async function sendScheduledReminders(organizationId?: string) {
  console.log("[Cron] Sending scheduled reminders...")

  // In production, this would process EmailQueue
  // For now, just placeholder

  return { sent: 0 }
}

// Run all cron tasks for a specific organization
export async function runAllCronTasks(organizationId?: string) {
  console.log(`[Cron] Running all cron tasks${organizationId ? ` for organization ${organizationId}` : " globally"}...`)

  const results = {
    deadlines: await checkUpcomingDeadlines(organizationId),
    overdueReviews: await checkOverdueReviews(organizationId),
    expiredInvitations: await expireInvitations(organizationId),
    cleanedSessions: organizationId ? { cleaned: 0 } : await cleanupSessions(), // Sessions are global
    sentReminders: await sendScheduledReminders(organizationId),
  }

  console.log("[Cron] All tasks completed:", results)
  return results
}

// Run cron tasks for all active organizations
export async function runCronForAllOrganizations() {
  console.log("[Cron] Running cron tasks for all active organizations...")

  const organizations = await prisma.organization.findMany({
    where: {
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
    },
  })

  const results = []
  for (const org of organizations) {
    console.log(`[Cron] Processing organization: ${org.name}`)
    const result = await runAllCronTasks(org.id)
    results.push({ organizationId: org.id, organizationName: org.name, ...result })
  }

  // Also clean up global sessions
  await cleanupSessions()

  console.log(`[Cron] Completed cron tasks for ${organizations.length} organizations`)
  return results
}
