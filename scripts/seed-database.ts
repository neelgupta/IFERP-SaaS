// Database Seeding Script
// Run with: npx ts-node scripts/seed-database.ts
// Or: npm run db:seed

import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Starting database seed...")

  // Clean existing data (optional - uncomment if needed)
  // await cleanDatabase()

  // 1. Create Users
  console.log("Creating users...")
  const passwordHash = await bcrypt.hash("password123", 12)

  const admin = await prisma.user.upsert({
    where: { email: "admin@iferp.org" },
    update: {},
    create: {
      email: "admin@iferp.org",
      passwordHash,
      firstName: "System",
      lastName: "Administrator",
      roles: ["ADMIN", "AUTHOR"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "IFERP",
      country: "India",
    },
  })

  const reviewer1 = await prisma.user.upsert({
    where: { email: "reviewer@example.com" },
    update: {},
    create: {
      email: "reviewer@example.com",
      passwordHash,
      firstName: "John",
      lastName: "Reviewer",
      roles: ["REVIEWER", "AUTHOR"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "MIT",
      country: "United States",
    },
  })

  const reviewer2 = await prisma.user.upsert({
    where: { email: "reviewer2@example.com" },
    update: {},
    create: {
      email: "reviewer2@example.com",
      passwordHash,
      firstName: "Jane",
      lastName: "Smith",
      roles: ["REVIEWER", "AUTHOR"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "Stanford University",
      country: "United States",
    },
  })

  const author = await prisma.user.upsert({
    where: { email: "author@example.com" },
    update: {},
    create: {
      email: "author@example.com",
      passwordHash,
      firstName: "Sarah",
      lastName: "Author",
      roles: ["AUTHOR"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "Oxford University",
      country: "United Kingdom",
    },
  })

  // 2. Create Reviewer Profiles
  console.log("Creating reviewer profiles...")
  await prisma.reviewerProfile.upsert({
    where: { userId: reviewer1.id },
    update: {},
    create: {
      userId: reviewer1.id,
      expertise: ["Machine Learning", "Deep Learning", "Computer Vision"],
      keywords: ["neural networks", "AI", "image recognition"],
      maxAssignments: 5,
      currentWorkload: 2,
      totalReviews: 15,
      avgRating: 4.5,
      isAvailable: true,
    },
  })

  await prisma.reviewerProfile.upsert({
    where: { userId: reviewer2.id },
    update: {},
    create: {
      userId: reviewer2.id,
      expertise: ["Natural Language Processing", "Data Mining", "Big Data"],
      keywords: ["NLP", "text mining", "data analytics"],
      maxAssignments: 4,
      currentWorkload: 1,
      totalReviews: 8,
      avgRating: 4.2,
      isAvailable: true,
    },
  })

  // 3. Create Conferences
  console.log("Creating conferences...")
  const conference1 = await prisma.conference.upsert({
    where: { id: "conf-icai-2024" },
    update: {},
    create: {
      id: "conf-icai-2024",
      name: "International Conference on Artificial Intelligence 2024",
      shortName: "ICAI 2024",
      description: "The premier conference for AI research and applications.",
      venue: "Convention Center",
      city: "San Francisco",
      country: "United States",
      startDate: new Date("2024-06-15"),
      endDate: new Date("2024-06-18"),
      submissionDeadline: new Date("2024-03-01"),
      reviewDeadline: new Date("2024-04-15"),
      notificationDate: new Date("2024-05-01"),
      cameraReadyDeadline: new Date("2024-05-20"),
      registrationDeadline: new Date("2024-06-01"),
      isActive: true,
      isPublished: true,
    },
  })

  const conference2 = await prisma.conference.upsert({
    where: { id: "conf-tis-2024" },
    update: {},
    create: {
      id: "conf-tis-2024",
      name: "Tech Innovation Summit 2024",
      shortName: "TIS 2024",
      description: "Exploring the frontiers of technology innovation.",
      venue: "Tech Park",
      city: "Bangalore",
      country: "India",
      startDate: new Date("2024-08-10"),
      endDate: new Date("2024-08-12"),
      submissionDeadline: new Date("2024-05-01"),
      reviewDeadline: new Date("2024-06-15"),
      notificationDate: new Date("2024-07-01"),
      cameraReadyDeadline: new Date("2024-07-20"),
      registrationDeadline: new Date("2024-08-01"),
      isActive: true,
      isPublished: true,
    },
  })

  // 4. Create Tracks
  console.log("Creating tracks...")
  const track1 = await prisma.track.create({
    data: {
      id: "track-ml",
      conferenceId: conference1.id,
      name: "Machine Learning",
      description: "Papers on machine learning algorithms and applications",
      sortOrder: 1,
    },
  })

  const track2 = await prisma.track.create({
    data: {
      id: "track-cv",
      conferenceId: conference1.id,
      name: "Computer Vision",
      description: "Papers on image processing and visual computing",
      sortOrder: 2,
    },
  })

  const track3 = await prisma.track.create({
    data: {
      id: "track-nlp",
      conferenceId: conference1.id,
      name: "Natural Language Processing",
      description: "Papers on NLP and text analysis",
      sortOrder: 3,
    },
  })

  const track4 = await prisma.track.create({
    data: {
      id: "track-dl",
      conferenceId: conference2.id,
      name: "Deep Learning",
      description: "Papers on deep neural networks",
      sortOrder: 1,
    },
  })

  const track5 = await prisma.track.create({
    data: {
      id: "track-blockchain",
      conferenceId: conference2.id,
      name: "Blockchain",
      description: "Papers on distributed ledger technology",
      sortOrder: 2,
    },
  })

  // 5. Create Submissions
  console.log("Creating submissions...")
  const submission1 = await prisma.submission.create({
    data: {
      id: "sub-001",
      conferenceId: conference1.id,
      trackId: track1.id,
      authorId: author.id,
      title: "Deep Learning for Medical Image Analysis",
      abstract: "This paper presents a novel deep learning approach for automated medical image analysis...",
      keywords: ["deep learning", "medical imaging", "CNN"],
      type: "FULL_PAPER",
      status: "DRAFT",
    },
  })

  const submission2 = await prisma.submission.create({
    data: {
      id: "sub-002",
      conferenceId: conference1.id,
      trackId: track3.id,
      authorId: author.id,
      title: "Machine Learning Approaches for Natural Language Processing",
      abstract: "We explore various machine learning techniques for NLP tasks...",
      keywords: ["NLP", "machine learning", "text classification"],
      type: "FULL_PAPER",
      status: "UNDER_REVIEW",
      submittedAt: new Date("2024-01-15"),
    },
  })

  const submission3 = await prisma.submission.create({
    data: {
      id: "sub-003",
      conferenceId: conference2.id,
      trackId: track4.id,
      authorId: author.id,
      title: "Quantum Computing Applications in Cryptography",
      abstract: "This research investigates the applications of quantum computing in modern cryptography...",
      keywords: ["quantum computing", "cryptography", "security"],
      type: "FULL_PAPER",
      status: "REVISION_REQUIRED",
      submittedAt: new Date("2024-01-10"),
    },
  })

  const submission4 = await prisma.submission.create({
    data: {
      id: "sub-004",
      conferenceId: conference1.id,
      trackId: track2.id,
      authorId: reviewer1.id,
      title: "Real-time Object Detection using YOLOv5",
      abstract: "We present improvements to YOLOv5 for real-time object detection...",
      keywords: ["YOLO", "object detection", "real-time"],
      type: "FULL_PAPER",
      status: "ACCEPTED",
      submittedAt: new Date("2024-01-05"),
    },
  })

  // 6. Create Co-Authors
  console.log("Creating co-authors...")
  await prisma.coAuthor.createMany({
    data: [
      {
        submissionId: submission1.id,
        email: "emily.zhang@university.edu",
        firstName: "Emily",
        lastName: "Zhang",
        affiliation: "University of Cambridge",
        country: "United Kingdom",
        sortOrder: 1,
        isCorresponding: false,
      },
      {
        submissionId: submission2.id,
        email: "jane.smith@stanford.edu",
        firstName: "Jane",
        lastName: "Smith",
        affiliation: "Stanford University",
        country: "United States",
        sortOrder: 1,
        isCorresponding: true,
      },
    ],
  })

  // 7. Create Reviews
  console.log("Creating reviews...")
  await prisma.review.create({
    data: {
      submissionId: submission2.id,
      reviewerId: reviewer1.id,
      status: "COMPLETED",
      originality: 4,
      contribution: 3,
      technicalQuality: 4,
      clarity: 4,
      depthOfResearch: 3,
      overallScore: 3.6,
      strengths: "Well-written paper with clear methodology.",
      weaknesses: "Limited comparison with state-of-the-art methods.",
      suggestions: "Include more baseline comparisons.",
      confidenceLevel: 4,
      recommendation: "minor_revision",
      submittedAt: new Date("2024-02-10"),
    },
  })

  await prisma.review.create({
    data: {
      submissionId: submission2.id,
      reviewerId: reviewer2.id,
      status: "IN_PROGRESS",
      deadline: new Date("2024-03-01"),
    },
  })

  // 8. Create Email Templates
  console.log("Creating email templates...")
  await prisma.emailTemplate.createMany({
    data: [
      {
        name: "submission_confirmation",
        subject: "Submission Received - {{conferenceShortName}}",
        body: `Dear {{authorName}},

Your paper titled "{{paperTitle}}" has been successfully submitted to {{conferenceName}}.

Submission ID: {{submissionId}}
Track: {{trackName}}
Type: {{submissionType}}

You will receive notification of the review decision by {{notificationDate}}.

Best regards,
{{conferenceName}} Organizing Committee`,
        variables: [
          "authorName",
          "paperTitle",
          "conferenceName",
          "conferenceShortName",
          "submissionId",
          "trackName",
          "submissionType",
          "notificationDate",
        ],
      },
      {
        name: "reviewer_invitation",
        subject: "Invitation to Review - {{conferenceShortName}}",
        body: `Dear {{reviewerName}},

You are invited to review a paper for {{conferenceName}}.

Paper Title: {{paperTitle}}
Abstract: {{abstract}}

Please respond to this invitation by {{deadline}}.

To accept: {{acceptLink}}
To decline: {{declineLink}}

Best regards,
{{conferenceName}} Program Committee`,
        variables: [
          "reviewerName",
          "conferenceName",
          "conferenceShortName",
          "paperTitle",
          "abstract",
          "deadline",
          "acceptLink",
          "declineLink",
        ],
      },
      {
        name: "decision_notification",
        subject: "Decision Notification - {{conferenceShortName}}",
        body: `Dear {{authorName}},

We have completed the review of your submission "{{paperTitle}}" to {{conferenceName}}.

Decision: {{decision}}

{{#if accepted}}
Congratulations! Please submit your camera-ready version by {{cameraReadyDeadline}}.
{{/if}}

Reviewer Comments:
{{reviewerComments}}

Best regards,
{{conferenceName}} Program Committee`,
        variables: [
          "authorName",
          "paperTitle",
          "conferenceName",
          "conferenceShortName",
          "decision",
          "accepted",
          "cameraReadyDeadline",
          "reviewerComments",
        ],
      },
    ],
  })

  // 9. Create System Settings
  console.log("Creating system settings...")
  await prisma.systemSetting.createMany({
    data: [
      {
        key: "site_name",
        value: JSON.stringify("Conference Management System"),
      },
      {
        key: "default_timezone",
        value: JSON.stringify("UTC"),
      },
      {
        key: "max_file_size_mb",
        value: JSON.stringify(50),
      },
      {
        key: "allowed_file_types",
        value: JSON.stringify(["pdf", "doc", "docx", "zip"]),
      },
      {
        key: "review_deadline_days",
        value: JSON.stringify(14),
      },
    ],
  })

  // 10. Create Sample Notifications
  console.log("Creating notifications...")
  await prisma.notification.createMany({
    data: [
      {
        userId: author.id,
        type: "SUBMISSION",
        title: "Submission Received",
        message: 'Your paper "Deep Learning for Medical Image Analysis" has been saved as a draft.',
        link: "/submissions/sub-001",
      },
      {
        userId: reviewer1.id,
        type: "REVIEW",
        title: "New Review Assignment",
        message: 'You have been assigned to review "Machine Learning Approaches for NLP".',
        link: "/reviewer/assignments/sub-002",
      },
    ],
  })

  console.log("✅ Database seeded successfully!")
  console.log("")
  console.log("📋 Created:")
  console.log("   - 4 Users (admin, 2 reviewers, 1 author)")
  console.log("   - 2 Reviewer Profiles")
  console.log("   - 2 Conferences")
  console.log("   - 5 Tracks")
  console.log("   - 4 Submissions")
  console.log("   - 2 Co-Authors")
  console.log("   - 2 Reviews")
  console.log("   - 3 Email Templates")
  console.log("   - 5 System Settings")
  console.log("   - 2 Notifications")
  console.log("")
  console.log("🔑 Login Credentials:")
  console.log("   Admin:    admin@iferp.org / password123")
  console.log("   Reviewer: reviewer@example.com / password123")
  console.log("   Author:   author@example.com / password123")
}

async function cleanDatabase() {
  console.log("🧹 Cleaning database...")

  // Delete in order to respect foreign key constraints
  await prisma.notification.deleteMany()
  await prisma.certificate.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.conferenceTicket.deleteMany()
  await prisma.sessionSlot.deleteMany()
  await prisma.conferenceSession.deleteMany()
  await prisma.plagiarismReport.deleteMany()
  await prisma.revisionRequest.deleteMany()
  await prisma.review.deleteMany()
  await prisma.reviewerInvitation.deleteMany()
  await prisma.coAuthor.deleteMany()
  await prisma.submissionFile.deleteMany()
  await prisma.submissionVersion.deleteMany()
  await prisma.submission.deleteMany()
  await prisma.track.deleteMany()
  await prisma.conferenceStaff.deleteMany()
  await prisma.conference.deleteMany()
  await prisma.reviewerProfile.deleteMany()
  await prisma.oTPCode.deleteMany()
  await prisma.session.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.emailTemplate.deleteMany()
  await prisma.systemSetting.deleteMany()
  await prisma.user.deleteMany()

  console.log("✅ Database cleaned!")
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
