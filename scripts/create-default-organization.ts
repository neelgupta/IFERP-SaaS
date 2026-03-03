import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function createDefaultOrganization() {
  console.log("Creating default organization...")

  try {
    // Check if default organization already exists
    const existing = await prisma.organization.findUnique({
      where: { slug: "iferp-default" },
    })

    if (existing) {
      console.log("Default organization already exists:", existing.id)
      return existing
    }

    // Create default organization
    const organization = await prisma.organization.create({
      data: {
        name: "IFERP",
        slug: "iferp-default",
        brandName: "IFERP",
        subdomain: "iferp.localhost",
        primaryDomain: null,
        domainVerified: true,

        // Branding
        logoUrl: null,
        faviconUrl: null,
        primaryColor: "#3B82F6",
        secondaryColor: "#10B981",

        // Contact
        supportEmail: "support@iferp.org",
        contactEmail: "contact@iferp.org",
        phone: null,

        // Subscription (Enterprise for default org)
        plan: "ENTERPRISE",
        status: "ACTIVE",
        trialEndsAt: null,
        subscriptionStartedAt: new Date(),
        subscriptionEndsAt: null,

        // Features (all enabled)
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

        // Limits (unlimited for enterprise)
        maxConferences: 999999,
        maxUsers: 999999,
        maxSubmissions: 999999,
        maxStorageGB: 999999,

        // Settings
        timezone: "UTC",
        locale: "en",
        currency: "USD",

        isActive: true,
        lastActivityAt: new Date(),
      },
    })

    console.log("✓ Default organization created successfully!")
    console.log("  ID:", organization.id)
    console.log("  Slug:", organization.slug)
    console.log("  Name:", organization.brandName)

    return organization
  } catch (error) {
    console.error("Error creating default organization:", error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run if executed directly
if (require.main === module) {
  createDefaultOrganization()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}

export { createDefaultOrganization }
