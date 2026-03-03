import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function addPerformanceIndexes() {
  console.log("Adding performance indexes...")

  try {
    // Add indexes for organizationId on all major tables
    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_organization_id 
      ON "User"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_conferences_organization_id 
      ON "Conference"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_submissions_organization_id 
      ON "Submission"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reviews_organization_id 
      ON "Review"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_organization_id 
      ON "Payment"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_certificates_organization_id 
      ON "Certificate"("organizationId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_organization_id 
      ON "Notification"("organizationId");
    `

    // Add composite indexes for common queries
    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_submissions_org_conference 
      ON "Submission"("organizationId", "conferenceId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_submissions_org_status 
      ON "Submission"("organizationId", "status");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reviews_org_submission 
      ON "Review"("organizationId", "submissionId");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_org_status 
      ON "Payment"("organizationId", "status");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_conferences_org_status 
      ON "Conference"("organizationId", "status");
    `

    // Add index for domain lookups in Organization table
    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_organizations_subdomain 
      ON "Organization"("subdomain");
    `

    await prisma.$executeRaw`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_organizations_primary_domain 
      ON "Organization"("primaryDomain");
    `

    console.log("✅ All performance indexes added successfully")
  } catch (error) {
    console.error("❌ Error adding indexes:", error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

addPerformanceIndexes()
  .then(() => {
    console.log("Index creation complete")
    process.exit(0)
  })
  .catch((error) => {
    console.error("Failed to add indexes:", error)
    process.exit(1)
  })
