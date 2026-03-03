/**
 * Production Database Seed Script
 *
 * This script seeds the database with essential data for production deployment.
 * Run with: npx ts-node scripts/seed-production.ts
 *
 * WARNING: This script should only be run once on a fresh database.
 */

import { PrismaClient } from "@prisma/client"
import * as bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Starting production database seed...")

  // 1. Create default organization
  console.log("📦 Creating default organization...")
  const organization = await prisma.organization.upsert({
    where: { slug: "iferp-main" },
    update: {},
    create: {
      name: "IFERP - Institute For Engineering Research and Publication",
      slug: "iferp-main",
      subdomain: "app",
      brandName: "IFERP",
      supportEmail: "support@iferp.org",
      contactEmail: "contact@iferp.org",
      plan: "ENTERPRISE",
      status: "ACTIVE",
      maxConferences: 999,
      maxUsers: 99999,
      maxSubmissions: 999999,
      enabledFeatures: [
        "submissions",
        "reviews",
        "payments",
        "certificates",
        "plagiarism",
        "sessions",
        "analytics",
        "api_access",
        "messaging",
        "newsletters",
      ],
    },
  })
  console.log(`✅ Organization created: ${organization.name}`)

  // 2. Create super admin user
  console.log("👤 Creating super admin user...")
  const adminPassword = await bcrypt.hash("ChangeThisPassword!", 12)
  const adminUser = await prisma.user.upsert({
    where: {
      organizationId_email: {
        organizationId: organization.id,
        email: "admin@iferp.org",
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      email: "admin@iferp.org",
      passwordHash: adminPassword,
      firstName: "Super",
      lastName: "Admin",
      role: "ADMIN",
      isEmailVerified: true,
      isProfileComplete: true,
    },
  })
  console.log(`✅ Admin user created: ${adminUser.email}`)

  // 3. Create admin profile
  await prisma.adminProfile.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      permissionsLevel: "full",
      twoFactorEnabled: false,
    },
  })

  // 4. Create currency configurations
  console.log("💰 Creating currency configurations...")
  const currencies = [
    {
      code: "INR",
      name: "Indian Rupee",
      symbol: "₹",
      symbolPosition: "before",
      decimalPlaces: 2,
      isBaseCurrency: true,
      isActive: true,
    },
    {
      code: "USD",
      name: "US Dollar",
      symbol: "$",
      symbolPosition: "before",
      decimalPlaces: 2,
      isBaseCurrency: false,
      isActive: true,
    },
  ]

  for (const currency of currencies) {
    await prisma.currencyConfig.upsert({
      where: { code: currency.code },
      update: {},
      create: currency,
    })
  }
  console.log("✅ Currencies configured")

  // 5. Create default exchange rate
  console.log("💱 Creating exchange rate...")
  await prisma.exchangeRate.create({
    data: {
      fromCurrency: "USD",
      toCurrency: "INR",
      rate: 83.0,
      source: "manual",
      notes: "Initial seed rate",
    },
  })
  console.log("✅ Exchange rate created")

  // 6. Create exchange rate config
  await prisma.exchangeRateConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      managementMode: "manual",
      requireApproval: true,
    },
  })

  // 7. Create email templates
  console.log("📧 Creating email templates...")
  const emailTemplates = [
    {
      name: "submission_received",
      subject: "Paper Submission Received - {{paperTitle}}",
      body: `Dear {{authorName}},

Thank you for submitting your paper titled "{{paperTitle}}" to {{conferenceName}}.

Your submission ID is: {{submissionId}}

You can track the status of your submission by logging into your account.

Best regards,
{{conferenceName}} Team`,
      variables: ["authorName", "paperTitle", "conferenceName", "submissionId"],
    },
    {
      name: "review_assigned",
      subject: "New Review Assignment - {{conferenceName}}",
      body: `Dear {{reviewerName}},

You have been assigned a new paper to review for {{conferenceName}}.

Paper Title: {{paperTitle}}
Deadline: {{deadline}}

Please log in to your account to access the submission and submit your review.

Best regards,
{{conferenceName}} Team`,
      variables: ["reviewerName", "paperTitle", "conferenceName", "deadline"],
    },
    {
      name: "paper_accepted",
      subject: "Congratulations! Your Paper Has Been Accepted - {{conferenceName}}",
      body: `Dear {{authorName}},

We are pleased to inform you that your paper titled "{{paperTitle}}" has been accepted for presentation at {{conferenceName}}.

Please log in to your account to view the reviewer feedback and submit your camera-ready version.

Registration Deadline: {{registrationDeadline}}
Camera-Ready Deadline: {{cameraReadyDeadline}}

Best regards,
{{conferenceName}} Team`,
      variables: ["authorName", "paperTitle", "conferenceName", "registrationDeadline", "cameraReadyDeadline"],
    },
    {
      name: "paper_rejected",
      subject: "Decision on Your Paper - {{conferenceName}}",
      body: `Dear {{authorName}},

Thank you for submitting your paper titled "{{paperTitle}}" to {{conferenceName}}.

After careful review, we regret to inform you that your paper was not accepted for publication.

Please log in to your account to view the reviewer feedback.

We encourage you to consider our future conferences.

Best regards,
{{conferenceName}} Team`,
      variables: ["authorName", "paperTitle", "conferenceName"],
    },
    {
      name: "payment_confirmation",
      subject: "Payment Confirmation - {{conferenceName}}",
      body: `Dear {{authorName}},

Your payment of {{amount}} for {{conferenceName}} has been successfully processed.

Transaction ID: {{transactionId}}
Payment Date: {{paymentDate}}

Thank you for your registration.

Best regards,
{{conferenceName}} Team`,
      variables: ["authorName", "amount", "conferenceName", "transactionId", "paymentDate"],
    },
    {
      name: "reviewer_invitation",
      subject: "Invitation to Review - {{conferenceName}}",
      body: `Dear {{reviewerName}},

We would like to invite you to serve as a reviewer for {{conferenceName}}.

Your expertise in {{expertiseArea}} would be valuable for reviewing submissions in this field.

To accept or decline this invitation, please click the link below:
{{invitationLink}}

This invitation expires on {{expiryDate}}.

Best regards,
{{conferenceName}} Team`,
      variables: ["reviewerName", "conferenceName", "expertiseArea", "invitationLink", "expiryDate"],
    },
  ]

  for (const template of emailTemplates) {
    await prisma.emailTemplate.upsert({
      where: {
        organizationId_name: {
          organizationId: organization.id,
          name: template.name,
        },
      },
      update: {},
      create: {
        organizationId: organization.id,
        ...template,
      },
    })
  }
  console.log("✅ Email templates created")

  // 8. Create messaging settings
  console.log("💬 Creating messaging settings...")
  await prisma.messagingSettings.upsert({
    where: { organizationId: organization.id },
    update: {},
    create: {
      organizationId: organization.id,
      isEnabled: true,
      enableContactMasking: true,
      enableAuditLogging: true,
      enableBulkMessaging: true,
      maskingLevel: "STRICT",
      senderName: "IFERP Conference Team",
      maxBulkRecipients: 500,
      maxAttachmentSizeMb: 25,
      retentionDays: 365,
    },
  })
  console.log("✅ Messaging settings created")

  // 9. Create system settings
  console.log("⚙️ Creating system settings...")
  const systemSettings = [
    { key: "maintenance_mode", value: { enabled: false, message: "" } },
    { key: "registration_enabled", value: { enabled: true } },
    { key: "max_file_size_mb", value: { size: 50 } },
    { key: "allowed_file_types", value: { types: ["pdf", "doc", "docx"] } },
    { key: "plagiarism_threshold", value: { percentage: 25 } },
  ]

  for (const setting of systemSettings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    })
  }
  console.log("✅ System settings created")

  console.log("\n🎉 Production seed completed successfully!")
  console.log("\n⚠️  IMPORTANT: Change the admin password immediately!")
  console.log("   Admin email: admin@iferp.org")
  console.log("   Default password: ChangeThisPassword!")
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
