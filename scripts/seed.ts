// Database Seeding Script
// Run with: npx ts-node scripts/seed.ts

import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("Starting database seed...")

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 12)
  const admin = await prisma.user.upsert({
    where: { email: "admin@iferp.org" },
    update: {},
    create: {
      email: "admin@iferp.org",
      passwordHash: adminPassword,
      firstName: "System",
      lastName: "Administrator",
      roles: ["ADMIN"],
      isEmailVerified: true,
      isProfileComplete: true,
    },
  })
  console.log("Created admin user:", admin.email)

  // Create sample reviewer
  const reviewerPassword = await bcrypt.hash("reviewer123", 12)
  const reviewer = await prisma.user.upsert({
    where: { email: "reviewer@example.com" },
    update: {},
    create: {
      email: "reviewer@example.com",
      passwordHash: reviewerPassword,
      firstName: "John",
      lastName: "Reviewer",
      roles: ["REVIEWER"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "MIT",
      country: "USA",
    },
  })
  console.log("Created reviewer user:", reviewer.email)

  // Create reviewer profile
  await prisma.reviewerProfile.upsert({
    where: { userId: reviewer.id },
    update: {},
    create: {
      userId: reviewer.id,
      expertise: ["Machine Learning", "Computer Vision", "NLP"],
      keywords: ["deep learning", "neural networks", "AI"],
      maxAssignments: 5,
    },
  })

  // Create sample author
  const authorPassword = await bcrypt.hash("author123", 12)
  const author = await prisma.user.upsert({
    where: { email: "author@example.com" },
    update: {},
    create: {
      email: "author@example.com",
      passwordHash: authorPassword,
      firstName: "Jane",
      lastName: "Author",
      roles: ["AUTHOR"],
      isEmailVerified: true,
      isProfileComplete: true,
      affiliation: "Stanford University",
      country: "USA",
      orcid: "0000-0001-2345-6789",
    },
  })
  console.log("Created author user:", author.email)

  // Create sample conference
  const conference = await prisma.conference.upsert({
    where: { id: "conf-2024-ai" },
    update: {},
    create: {
      id: "conf-2024-ai",
      name: "International Conference on Artificial Intelligence 2024",
      shortName: "ICAI 2024",
      description: "The premier conference for AI researchers and practitioners to present cutting-edge research.",
      venue: "Convention Center",
      city: "San Francisco",
      country: "USA",
      startDate: new Date("2024-09-15"),
      endDate: new Date("2024-09-18"),
      submissionDeadline: new Date("2024-06-01"),
      reviewDeadline: new Date("2024-07-15"),
      notificationDate: new Date("2024-07-30"),
      cameraReadyDeadline: new Date("2024-08-15"),
      registrationDeadline: new Date("2024-09-01"),
      isActive: true,
      isPublished: true,
    },
  })
  console.log("Created conference:", conference.shortName)

  // Create tracks
  const tracks = [
    { name: "Machine Learning", description: "Papers on ML algorithms and applications" },
    { name: "Computer Vision", description: "Papers on image and video processing" },
    { name: "Natural Language Processing", description: "Papers on NLP and text analysis" },
    { name: "Robotics", description: "Papers on robotics and autonomous systems" },
  ]

  for (const track of tracks) {
    await prisma.track.create({
      data: {
        conferenceId: conference.id,
        name: track.name,
        description: track.description,
      },
    })
  }
  console.log("Created tracks")

  // Create sample submission
  const submission = await prisma.submission.create({
    data: {
      conferenceId: conference.id,
      authorId: author.id,
      title: "Deep Learning Approaches for Medical Image Analysis",
      abstract:
        "This paper presents novel deep learning techniques for analyzing medical images, achieving state-of-the-art results on benchmark datasets.",
      keywords: ["deep learning", "medical imaging", "CNN", "healthcare"],
      type: "FULL_PAPER",
      status: "SUBMITTED",
      currentVersion: 1,
      submittedAt: new Date(),
    },
  })
  console.log("Created sample submission:", submission.title)

  // Create email templates
  const templates = [
    {
      name: "submission_confirmation",
      subject: "Paper Submission Confirmation - {{conference_name}}",
      body: 'Dear {{author_name}},\n\nYour paper titled "{{paper_title}}" has been successfully submitted to {{conference_name}}.\n\nSubmission ID: {{submission_id}}\n\nYou will be notified once the review process is complete.\n\nBest regards,\nIFERP Conference Team',
      variables: ["author_name", "paper_title", "conference_name", "submission_id"],
    },
    {
      name: "review_assignment",
      subject: "Review Assignment - {{conference_name}}",
      body: "Dear {{reviewer_name}},\n\nYou have been assigned to review a paper for {{conference_name}}.\n\nPaper Title: {{paper_title}}\nDeadline: {{deadline}}\n\nPlease login to your reviewer dashboard to complete the review.\n\nBest regards,\nIFERP Conference Team",
      variables: ["reviewer_name", "paper_title", "conference_name", "deadline"],
    },
    {
      name: "paper_accepted",
      subject: "Congratulations! Your Paper Has Been Accepted - {{conference_name}}",
      body: 'Dear {{author_name}},\n\nWe are pleased to inform you that your paper titled "{{paper_title}}" has been accepted for presentation at {{conference_name}}.\n\nCamera-ready deadline: {{camera_ready_deadline}}\n\nPlease submit your camera-ready version before the deadline.\n\nCongratulations!\n\nBest regards,\nIFERP Conference Team',
      variables: ["author_name", "paper_title", "conference_name", "camera_ready_deadline"],
    },
  ]

  for (const template of templates) {
    await prisma.emailTemplate.upsert({
      where: { name: template.name },
      update: {},
      create: template,
    })
  }
  console.log("Created email templates")

  console.log("Database seed completed successfully!")
}

main()
  .catch((e) => {
    console.error("Seed error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
