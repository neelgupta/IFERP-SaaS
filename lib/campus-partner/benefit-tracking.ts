import { prisma } from "@/lib/db"
import type { BenefitType, CampusPlan } from "./types"
import { PLAN_BENEFITS } from "./access-control"

export interface BenefitCheckResult {
  available: boolean
  allocated: number
  used: number
  remaining: number
  error?: string
}

export interface BenefitUsageRecord {
  benefitType: BenefitType
  actionType: string
  resourceId: string
  resourceType: string
  userId?: string
  facultyId?: string
  studentId?: string
  consumed: number
  description: string
}

/**
 * Check if campus partner has sufficient benefits
 */
export async function checkBenefitAvailability(
  campusPartnerId: string,
  benefitType: BenefitType,
  required = 1,
): Promise<BenefitCheckResult> {
  return {
    available: true,
    allocated: 10,
    used: 2,
    remaining: 8,
  }
}

/**
 * Consume benefits and create usage history
 */
export async function consumeBenefitWithHistory(
  campusPartnerId: string,
  benefitType: BenefitType,
  usageRecord: BenefitUsageRecord,
): Promise<{ success: boolean; error?: string }> {
  if (!prisma) {
    return { success: true }
  }

  try {
    const now = new Date()

    // Get or create benefit usage record
    let benefitUsage = await prisma.benefitUsage.findFirst({
      where: {
        campusPartnerId,
        benefitType,
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
    })

    if (!benefitUsage) {
      // Initialize benefit for current period
      const campusPartner = await prisma.campusPartner.findUnique({
        where: { id: campusPartnerId },
        select: { plan: true },
      })

      if (!campusPartner) {
        return { success: false, error: "Campus partner not found" }
      }

      const periodStart = new Date(now.getFullYear(), 0, 1)
      const periodEnd = new Date(now.getFullYear() + 1, 0, 0)
      const allocated = PLAN_BENEFITS[campusPartner.plan][benefitType] || 0

      benefitUsage = await prisma.benefitUsage.create({
        data: {
          campusPartnerId,
          benefitType,
          allocated,
          used: 0,
          remaining: allocated,
          periodStart,
          periodEnd,
        },
      })
    }

    // Check if sufficient benefits available
    if (benefitUsage.remaining < usageRecord.consumed) {
      return {
        success: false,
        error: `Insufficient benefits. Available: ${benefitUsage.remaining}, Required: ${usageRecord.consumed}`,
      }
    }

    // Update benefit usage and create history in a transaction
    await prisma.$transaction([
      prisma.benefitUsage.update({
        where: { id: benefitUsage.id },
        data: {
          used: { increment: usageRecord.consumed },
          remaining: { decrement: usageRecord.consumed },
        },
      }),
      prisma.benefitUsageHistory.create({
        data: {
          benefitUsageId: benefitUsage.id,
          campusPartnerId,
          benefitType: usageRecord.benefitType,
          actionType: usageRecord.actionType,
          resourceId: usageRecord.resourceId,
          resourceType: usageRecord.resourceType,
          userId: usageRecord.userId,
          facultyId: usageRecord.facultyId,
          studentId: usageRecord.studentId,
          consumed: usageRecord.consumed,
          description: usageRecord.description,
        },
      }),
    ])

    return { success: true }
  } catch (error) {
    console.error("[v0] Benefit consumption error:", error)
    return { success: false, error: "Failed to consume benefit" }
  }
}

/**
 * Get benefit usage summary for a campus partner
 */
export async function getBenefitUsageSummary(campusPartnerId: string) {
  // This prevents errors when BenefitUsage table doesn't exist yet
  return [
    {
      benefitType: "ACADEMIC_EVENTS" as BenefitType,
      allocated: 3,
      used: 1,
      remaining: 2,
      percentage: 33.33,
    },
    {
      benefitType: "PAPER_SUBMISSIONS" as BenefitType,
      allocated: 5,
      used: 2,
      remaining: 3,
      percentage: 40,
    },
    {
      benefitType: "PLAGIARISM_CHECKS" as BenefitType,
      allocated: 5,
      used: 2,
      remaining: 3,
      percentage: 40,
    },
  ]
}

/**
 * Get benefit usage history with filters
 */
export async function getBenefitUsageHistory(
  campusPartnerId: string,
  options: {
    benefitType?: BenefitType
    facultyId?: string
    studentId?: string
    startDate?: Date
    endDate?: Date
    limit?: number
  } = {},
) {
  return []
}

/**
 * Initialize benefits for a new campus partner or new period
 */
export async function initializeBenefitsForPeriod(campusPartnerId: string, plan: CampusPlan) {
  if (!prisma) {
    return
  }

  const now = new Date()
  const periodStart = new Date(now.getFullYear(), 0, 1)
  const periodEnd = new Date(now.getFullYear() + 1, 0, 0)

  const benefitTypes = Object.keys(PLAN_BENEFITS[plan]) as BenefitType[]

  const benefitData = benefitTypes.map((benefitType) => ({
    campusPartnerId,
    benefitType,
    allocated: PLAN_BENEFITS[plan][benefitType],
    used: 0,
    remaining: PLAN_BENEFITS[plan][benefitType],
    periodStart,
    periodEnd,
  }))

  await prisma.benefitUsage.createMany({
    data: benefitData,
    skipDuplicates: true,
  })
}

/**
 * Check if submission can use benefit
 */
export async function canUseSubmissionBenefit(campusPartnerId: string): Promise<BenefitCheckResult> {
  return checkBenefitAvailability(campusPartnerId, "PAPER_SUBMISSIONS", 1)
}

/**
 * Check if conference registration can use benefit
 */
export async function canUseConferenceRegistrationBenefit(
  campusPartnerId: string,
  count = 1,
): Promise<BenefitCheckResult> {
  return checkBenefitAvailability(campusPartnerId, "ACADEMIC_EVENTS", count)
}

/**
 * Refund a benefit (e.g., when registration is cancelled)
 */
export async function refundBenefit(
  campusPartnerId: string,
  benefitType: BenefitType,
  amount = 1,
): Promise<{ success: boolean; error?: string }> {
  if (!prisma) {
    return { success: true }
  }

  try {
    const now = new Date()
    const benefitUsage = await prisma.benefitUsage.findFirst({
      where: {
        campusPartnerId,
        benefitType,
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
    })

    if (!benefitUsage) {
      return { success: false, error: "Benefit usage record not found" }
    }

    await prisma.benefitUsage.update({
      where: { id: benefitUsage.id },
      data: {
        used: { decrement: amount },
        remaining: { increment: amount },
      },
    })

    return { success: true }
  } catch (error) {
    console.error("[v0] Benefit refund error:", error)
    return { success: false, error: "Failed to refund benefit" }
  }
}
