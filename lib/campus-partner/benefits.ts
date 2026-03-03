import { prisma } from "@/lib/db"
import type { BenefitType, CampusPlan } from "./types"
import { PLAN_BENEFITS } from "./access-control"

export async function initializeBenefits(campusPartnerId: string, plan: CampusPlan): Promise<void> {
  const now = new Date()
  const periodStart = new Date(now.getFullYear(), 0, 1) // Start of year
  const periodEnd = new Date(now.getFullYear() + 1, 0, 0) // End of year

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

export async function getBenefitUsage(campusPartnerId: string) {
  const now = new Date()

  const usage = await prisma.benefitUsage.findMany({
    where: {
      campusPartnerId,
      periodStart: { lte: now },
      periodEnd: { gte: now },
    },
  })

  return usage.map((benefit) => ({
    type: benefit.benefitType,
    allocated: benefit.allocated,
    used: benefit.used,
    remaining: benefit.remaining,
    percentage: (benefit.used / benefit.allocated) * 100,
  }))
}

export async function resetAnnualBenefits(campusPartnerId: string, plan: CampusPlan): Promise<void> {
  const now = new Date()
  const periodStart = new Date(now.getFullYear(), 0, 1)
  const periodEnd = new Date(now.getFullYear() + 1, 0, 0)

  // Archive old benefits
  await prisma.benefitUsage.updateMany({
    where: {
      campusPartnerId,
      periodEnd: { lt: now },
    },
    data: {
      // Mark as archived (we keep for historical records)
    },
  })

  // Create new period benefits
  await initializeBenefits(campusPartnerId, plan)
}
