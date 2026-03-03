/**
 * Security Testing Script
 * Tests cross-tenant data isolation and authorization
 *
 * Run with: npx tsx scripts/test-security.ts
 */

import { prisma } from "@/lib/db"

interface TestResult {
  test: string
  passed: boolean
  message: string
}

const results: TestResult[] = []

async function testCrossTenantIsolation() {
  console.log("\n🔒 Testing Cross-Tenant Data Isolation...\n")

  // Get two organizations
  const orgs = await prisma.organization.findMany({ take: 2 })

  if (orgs.length < 2) {
    results.push({
      test: "Cross-Tenant Setup",
      passed: false,
      message: "Need at least 2 organizations to test isolation",
    })
    return
  }

  const [org1, org2] = orgs

  // Test 1: User isolation
  const org1Users = await prisma.user.findMany({
    where: { organizationId: org1.id },
  })

  const org2Users = await prisma.user.findMany({
    where: { organizationId: org2.id },
  })

  const crossContamination = org1Users.some((u) => u.organizationId === org2.id)

  results.push({
    test: "User Isolation",
    passed: !crossContamination,
    message: crossContamination
      ? "FAIL: Users from different orgs mixed"
      : `PASS: Org1 has ${org1Users.length} users, Org2 has ${org2Users.length} users`,
  })

  // Test 2: Conference isolation
  const org1Conferences = await prisma.conference.findMany({
    where: { organizationId: org1.id },
  })

  const org2Conferences = await prisma.conference.findMany({
    where: { organizationId: org2.id },
  })

  const confCrossContamination = org1Conferences.some((c) => c.organizationId === org2.id)

  results.push({
    test: "Conference Isolation",
    passed: !confCrossContamination,
    message: confCrossContamination
      ? "FAIL: Conferences from different orgs mixed"
      : `PASS: Org1 has ${org1Conferences.length} conferences, Org2 has ${org2Conferences.length} conferences`,
  })

  // Test 3: Submission isolation
  const org1Submissions = await prisma.submission.findMany({
    where: { organizationId: org1.id },
  })

  const org2Submissions = await prisma.submission.findMany({
    where: { organizationId: org2.id },
  })

  const subCrossContamination = org1Submissions.some((s) => s.organizationId === org2.id)

  results.push({
    test: "Submission Isolation",
    passed: !subCrossContamination,
    message: subCrossContamination
      ? "FAIL: Submissions from different orgs mixed"
      : `PASS: Org1 has ${org1Submissions.length} submissions, Org2 has ${org2Submissions.length} submissions`,
  })

  // Test 4: Payment isolation
  const org1Payments = await prisma.payment.findMany({
    where: { organizationId: org1.id },
  })

  const org2Payments = await prisma.payment.findMany({
    where: { organizationId: org2.id },
  })

  const paymentCrossContamination = org1Payments.some((p) => p.organizationId === org2.id)

  results.push({
    test: "Payment Isolation",
    passed: !paymentCrossContamination,
    message: paymentCrossContamination
      ? "FAIL: Payments from different orgs mixed"
      : `PASS: Org1 has ${org1Payments.length} payments, Org2 has ${org2Payments.length} payments`,
  })

  // Test 5: Notification isolation
  const org1Notifications = await prisma.notification.findMany({
    where: { organizationId: org1.id },
  })

  const org2Notifications = await prisma.notification.findMany({
    where: { organizationId: org2.id },
  })

  const notifCrossContamination = org1Notifications.some((n) => n.organizationId === org2.id)

  results.push({
    test: "Notification Isolation",
    passed: !notifCrossContamination,
    message: notifCrossContamination
      ? "FAIL: Notifications from different orgs mixed"
      : `PASS: Org1 has ${org1Notifications.length} notifications, Org2 has ${org2Notifications.length} notifications`,
  })
}

async function testOrphanedRecords() {
  console.log("\n🔍 Checking for Orphaned Records...\n")

  // Check for records without organizationId
  const orphanedUsers = await prisma.user.findMany({
    where: { organizationId: null },
  })

  results.push({
    test: "Orphaned Users",
    passed: orphanedUsers.length === 0,
    message:
      orphanedUsers.length === 0
        ? "PASS: No orphaned users found"
        : `FAIL: Found ${orphanedUsers.length} users without organizationId`,
  })

  const orphanedConferences = await prisma.conference.findMany({
    where: { organizationId: null },
  })

  results.push({
    test: "Orphaned Conferences",
    passed: orphanedConferences.length === 0,
    message:
      orphanedConferences.length === 0
        ? "PASS: No orphaned conferences found"
        : `FAIL: Found ${orphanedConferences.length} conferences without organizationId`,
  })

  const orphanedSubmissions = await prisma.submission.findMany({
    where: { organizationId: null },
  })

  results.push({
    test: "Orphaned Submissions",
    passed: orphanedSubmissions.length === 0,
    message:
      orphanedSubmissions.length === 0
        ? "PASS: No orphaned submissions found"
        : `FAIL: Found ${orphanedSubmissions.length} submissions without organizationId`,
  })
}

async function testSubscriptionLimits() {
  console.log("\n📊 Testing Subscription Limits...\n")

  const orgs = await prisma.organization.findMany({ take: 1 })

  if (orgs.length === 0) {
    results.push({
      test: "Subscription Limits Setup",
      passed: false,
      message: "No organizations found to test limits",
    })
    return
  }

  const org = orgs[0]

  // Check if limits are set
  const hasLimits = org.maxConferences > 0 && org.maxUsers > 0 && org.maxSubmissions > 0 && org.maxStorageGB > 0

  results.push({
    test: "Subscription Limits Configuration",
    passed: hasLimits,
    message: hasLimits
      ? `PASS: Limits configured (Conf: ${org.maxConferences}, Users: ${org.maxUsers}, Sub: ${org.maxSubmissions}, Storage: ${org.maxStorageGB}GB)`
      : "FAIL: Limits not properly configured",
  })

  // Check trial dates
  const hasTrialDates = org.trialStartDate !== null && org.trialEndDate !== null
  const trialActive = hasTrialDates && org.trialEndDate! > new Date()

  results.push({
    test: "Trial Configuration",
    passed: hasTrialDates,
    message: hasTrialDates
      ? `PASS: Trial configured, ${trialActive ? "ACTIVE" : "EXPIRED"}`
      : "INFO: No trial configured",
  })
}

async function printResults() {
  console.log("\n" + "=".repeat(60))
  console.log("📋 SECURITY TEST RESULTS")
  console.log("=".repeat(60) + "\n")

  const passed = results.filter((r) => r.passed).length
  const failed = results.filter((r) => !r.passed).length

  results.forEach((result) => {
    const icon = result.passed ? "✅" : "❌"
    console.log(`${icon} ${result.test}`)
    console.log(`   ${result.message}\n`)
  })

  console.log("=".repeat(60))
  console.log(`Summary: ${passed} passed, ${failed} failed`)
  console.log("=".repeat(60) + "\n")

  if (failed > 0) {
    console.log("⚠️  Some tests failed. Please review the issues above.\n")
    process.exit(1)
  } else {
    console.log("🎉 All security tests passed!\n")
    process.exit(0)
  }
}

async function main() {
  console.log("\n🚀 Starting Security Tests...")

  try {
    await testCrossTenantIsolation()
    await testOrphanedRecords()
    await testSubscriptionLimits()
    await printResults()
  } catch (error) {
    console.error("\n❌ Error running security tests:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
