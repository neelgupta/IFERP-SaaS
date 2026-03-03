import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

/**
 * Phase 2 Migration Script
 * Migrates existing data to multi-tenant structure
 *
 * This script:
 * 1. Finds or creates the default organization
 * 2. Updates all existing records to reference the default organization
 * 3. Verifies data integrity after migration
 */

async function migrateToMultiTenant() {
  console.log("🚀 Starting multi-tenant migration...\n")

  try {
    // Step 1: Get or create default organization
    console.log("📦 Step 1: Ensuring default organization exists...")

    let defaultOrg = await prisma.organization.findUnique({
      where: { slug: "iferp-default" },
    })

    if (!defaultOrg) {
      console.log("  ⚠️  Default organization not found. Creating...")
      defaultOrg = await prisma.organization.create({
        data: {
          name: "IFERP",
          slug: "iferp-default",
          brandName: "IFERP",
          subdomain: "iferp.localhost",
          primaryDomain: null,
          domainVerified: true,
          logoUrl: null,
          faviconUrl: null,
          primaryColor: "#3B82F6",
          secondaryColor: "#10B981",
          supportEmail: "support@iferp.org",
          contactEmail: "contact@iferp.org",
          phone: null,
          plan: "ENTERPRISE",
          status: "ACTIVE",
          trialEndsAt: null,
          subscriptionStartedAt: new Date(),
          subscriptionEndsAt: null,
          enabledFeatures: [
            "submissions",
            "reviews",
            "payments",
            "plagiarism",
            "certificates",
            "sessions",
            "analytics",
            "api_access",
          ],
          maxConferences: 999999,
          maxUsers: 999999,
          maxSubmissions: 999999,
          maxStorageGB: 999999,
          timezone: "UTC",
          locale: "en",
          currency: "USD",
          isActive: true,
          lastActivityAt: new Date(),
        },
      })
      console.log("  ✅ Default organization created")
    } else {
      console.log("  ✅ Default organization found")
    }

    console.log(`     ID: ${defaultOrg.id}`)
    console.log(`     Slug: ${defaultOrg.slug}\n`)

    const orgId = defaultOrg.id

    // Step 2: Count existing records
    console.log("📊 Step 2: Counting existing records...")

    const counts = {
      users: await prisma.user.count(),
      conferences: await prisma.conference.count(),
      submissions: await prisma.submission.count(),
      reviews: await prisma.review.count(),
      payments: await prisma.payment.count(),
      certificates: await prisma.certificate.count(),
      notifications: await prisma.notification.count(),
    }

    console.log("  Current database state:")
    console.log(`    Users: ${counts.users}`)
    console.log(`    Conferences: ${counts.conferences}`)
    console.log(`    Submissions: ${counts.submissions}`)
    console.log(`    Reviews: ${counts.reviews}`)
    console.log(`    Payments: ${counts.payments}`)
    console.log(`    Certificates: ${counts.certificates}`)
    console.log(`    Notifications: ${counts.notifications}\n`)

    // Step 3: Migrate Users
    console.log("👥 Step 3: Migrating Users...")
    const usersUpdated = await prisma.user.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${usersUpdated.count} users\n`)

    // Step 4: Migrate Conferences
    console.log("🎓 Step 4: Migrating Conferences...")
    const conferencesUpdated = await prisma.conference.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${conferencesUpdated.count} conferences\n`)

    // Step 5: Migrate Tracks
    console.log("📚 Step 5: Migrating Conference Tracks...")
    const tracksUpdated = await prisma.track.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${tracksUpdated.count} tracks\n`)

    // Step 6: Migrate Submissions
    console.log("📝 Step 6: Migrating Submissions...")
    const submissionsUpdated = await prisma.submission.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${submissionsUpdated.count} submissions\n`)

    // Step 7: Migrate Submission Versions
    console.log("📄 Step 7: Migrating Submission Versions...")
    const versionsUpdated = await prisma.submissionVersion.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${versionsUpdated.count} submission versions\n`)

    // Step 8: Migrate Submission Files
    console.log("📎 Step 8: Migrating Submission Files...")
    const filesUpdated = await prisma.submissionFile.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${filesUpdated.count} submission files\n`)

    // Step 9: Migrate Reviews
    console.log("⭐ Step 9: Migrating Reviews...")
    const reviewsUpdated = await prisma.review.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${reviewsUpdated.count} reviews\n`)

    // Step 10: Migrate Reviewer Invitations
    console.log("✉️  Step 10: Migrating Reviewer Invitations...")
    const invitationsUpdated = await prisma.reviewerInvitation.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${invitationsUpdated.count} reviewer invitations\n`)

    // Step 11: Migrate Conference Sessions
    console.log("🗓️  Step 11: Migrating Conference Sessions...")
    const sessionsUpdated = await prisma.conferenceSession.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${sessionsUpdated.count} conference sessions\n`)

    // Step 12: Migrate Session Slots
    console.log("⏰ Step 12: Migrating Session Slots...")
    const slotsUpdated = await prisma.sessionSlot.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${slotsUpdated.count} session slots\n`)

    // Step 13: Migrate Payments
    console.log("💳 Step 13: Migrating Payments...")
    const paymentsUpdated = await prisma.payment.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${paymentsUpdated.count} payments\n`)

    // Step 14: Migrate Payment Attempts
    console.log("🔄 Step 14: Migrating Payment Attempts...")
    const attemptsUpdated = await prisma.paymentAttempt.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${attemptsUpdated.count} payment attempts\n`)

    // Step 15: Migrate Payment Gateway Configs
    console.log("⚙️  Step 15: Migrating Payment Gateway Configs...")
    const gatewaysUpdated = await prisma.paymentGatewayConfig.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${gatewaysUpdated.count} payment gateways\n`)

    // Step 16: Migrate Tax Configs
    console.log("📋 Step 16: Migrating Tax Configs...")
    const taxConfigsUpdated = await prisma.taxConfig.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${taxConfigsUpdated.count} tax configs\n`)

    // Step 17: Migrate Certificates
    console.log("🎓 Step 17: Migrating Certificates...")
    const certificatesUpdated = await prisma.certificate.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${certificatesUpdated.count} certificates\n`)

    // Step 18: Migrate Notifications
    console.log("🔔 Step 18: Migrating Notifications...")
    const notificationsUpdated = await prisma.notification.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${notificationsUpdated.count} notifications\n`)

    // Step 19: Migrate Plagiarism Reports
    console.log("🔍 Step 19: Migrating Plagiarism Reports...")
    const plagiarismUpdated = await prisma.plagiarismReport.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${plagiarismUpdated.count} plagiarism reports\n`)

    // Step 20: Migrate Email Templates
    console.log("📧 Step 20: Migrating Email Templates...")
    const emailTemplatesUpdated = await prisma.emailTemplate.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${emailTemplatesUpdated.count} email templates\n`)

    // Step 21: Migrate Sessions (auth sessions)
    console.log("🔐 Step 21: Migrating Auth Sessions...")
    const authSessionsUpdated = await prisma.session.updateMany({
      where: { organizationId: null },
      data: { organizationId: orgId },
    })
    console.log(`  ✅ Updated ${authSessionsUpdated.count} auth sessions\n`)

    // Step 22: Verification
    console.log("✅ Step 22: Verifying migration...")

    const verification = {
      users: await prisma.user.count({ where: { organizationId: orgId } }),
      conferences: await prisma.conference.count({ where: { organizationId: orgId } }),
      submissions: await prisma.submission.count({ where: { organizationId: orgId } }),
      reviews: await prisma.review.count({ where: { organizationId: orgId } }),
      payments: await prisma.payment.count({ where: { organizationId: orgId } }),
      certificates: await prisma.certificate.count({ where: { organizationId: orgId } }),
      notifications: await prisma.notification.count({ where: { organizationId: orgId } }),
    }

    console.log("  Records in default organization:")
    console.log(`    Users: ${verification.users}`)
    console.log(`    Conferences: ${verification.conferences}`)
    console.log(`    Submissions: ${verification.submissions}`)
    console.log(`    Reviews: ${verification.reviews}`)
    console.log(`    Payments: ${verification.payments}`)
    console.log(`    Certificates: ${verification.certificates}`)
    console.log(`    Notifications: ${verification.notifications}\n`)

    // Check for orphaned records
    const orphanedUsers = await prisma.user.count({ where: { organizationId: null } })
    const orphanedConferences = await prisma.conference.count({ where: { organizationId: null } })
    const orphanedSubmissions = await prisma.submission.count({ where: { organizationId: null } })

    if (orphanedUsers > 0 || orphanedConferences > 0 || orphanedSubmissions > 0) {
      console.log("  ⚠️  WARNING: Orphaned records found:")
      console.log(`    Users: ${orphanedUsers}`)
      console.log(`    Conferences: ${orphanedConferences}`)
      console.log(`    Submissions: ${orphanedSubmissions}\n`)
    } else {
      console.log("  ✅ No orphaned records found\n")
    }

    console.log("🎉 Migration completed successfully!\n")
    console.log("Next steps:")
    console.log("  1. Run: npm run db:generate")
    console.log("  2. Test the application")
    console.log("  3. Proceed to Phase 3 (Domain Routing)\n")
  } catch (error) {
    console.error("❌ Migration failed:", error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run if executed directly
if (require.main === module) {
  migrateToMultiTenant()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}

export { migrateToMultiTenant }
