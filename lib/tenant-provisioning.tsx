import { prisma } from "@/lib/db"
import { SubscriptionPlan, UserRole } from "@prisma/client"
import { getPlatformModule } from "@/lib/data/platform-modules"

interface ProvisionTenantData {
  organizationName: string
  subdomain: string
  adminEmail: string
  adminPassword: string // Already hashed
  adminFirstName?: string
  adminLastName?: string
  plan?: SubscriptionPlan
  selectedModules: string[] // Added selectedModules parameter
}

export async function provisionTenant(data: ProvisionTenantData) {
  const {
    organizationName,
    subdomain,
    adminEmail,
    adminPassword,
    adminFirstName,
    adminLastName,
    plan = SubscriptionPlan.BASIC,
    selectedModules,
  } = data

  // Create organization and admin user in a transaction
  const result = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: organizationName,
        slug: subdomain,
        brandName: organizationName,
        subdomain,
        supportEmail: adminEmail,
        contactEmail: adminEmail,
        status: "TRIAL",
        plan,
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days trial
        subscribedModules: selectedModules, // Use selected modules instead of default
        enabledFeatures: ["submissions", "reviews", "payments"],
      },
    })

    // Create admin user
    const adminUser = await tx.user.create({
      data: {
        organizationId: organization.id,
        email: adminEmail,
        passwordHash: adminPassword,
        firstName: adminFirstName || "Admin",
        lastName: adminLastName || "User",
        role: UserRole.ADMIN,
        isEmailVerified: true, // Auto-verify admin
      },
    })

    for (const moduleId of selectedModules) {
      const module = getPlatformModule(moduleId)
      if (module) {
        await tx.moduleSubscription.create({
          data: {
            organizationId: organization.id,
            moduleId: module.id,
            status: "ACTIVE",
            activatedAt: new Date(),
            monthlyPrice: module.price,
            currency: "USD",
          },
        })
      }
    }

    // Create default email templates
    await tx.emailTemplate.createMany({
      data: [
        {
          organizationId: organization.id,
          name: "welcome_email",
          subject: "Welcome to {{organizationName}}",
          body: "<p>Welcome to our platform!</p>",
          variables: ["organizationName", "userName"],
        },
        {
          organizationId: organization.id,
          name: "submission_confirmation",
          subject: "Submission Received - {{submissionId}}",
          body: "<p>Your submission has been received and is under review.</p>",
          variables: ["submissionId", "conferenceName"],
        },
        {
          organizationId: organization.id,
          name: "review_assignment",
          subject: "New Review Assignment",
          body: "<p>You have been assigned a new paper to review.</p>",
          variables: ["submissionId", "dueDate"],
        },
      ],
    })

    if (selectedModules.includes("module-cms")) {
      await tx.paymentGatewayConfig.createMany({
        data: [
          {
            organizationId: organization.id,
            name: "stripe",
            displayName: "Stripe",
            supportedCurrencies: ["USD"],
            isEnabled: false,
            priority: 1,
          },
          {
            organizationId: organization.id,
            name: "razorpay",
            displayName: "Razorpay",
            supportedCurrencies: ["INR"],
            isEnabled: false,
            priority: 2,
          },
        ],
      })
    }

    // Create default tax configuration
    await tx.taxConfig.create({
      data: {
        organizationId: organization.id,
        country: "US",
        taxRate: 0,
        taxName: "Tax",
        isEnabled: false,
      },
    })

    return { organization, adminUser }
  })

  return result
}
