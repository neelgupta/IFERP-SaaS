import { prisma } from "@/lib/db"
import type { BenefitType, CampusPlan } from "./types"

export const PLAN_FEATURES: Record<CampusPlan, Record<string, boolean | number>> = {
  SPARK: {
    aiResumeBuilder: false,
    docChat: true,
    collaborativeCourses: true,
    institutionalBadge: true,
    mou: true,
    seedFunding: true,
    internationalWebinars: true,
  },
  RISE: {
    aiResumeBuilder: true,
    docChat: true,
    enhancedVisibility: true,
    priorityEventRegistration: true,
    customWorkshopRequest: true,
    quarterlyMeetings: true,
    journalEditorOpportunities: true,
    careerCounseling: true,
    internshipOpportunities: true,
  },
  EXCEL: {
    aiResumeBuilder: true,
    accreditationSupport: true,
    researchCollaborationNetwork: true,
    customBranding: true,
    dedicatedAccountManager: true,
    monthlyStrategySessions: true,
    conferenceTrackChair: true,
    publicationFastTrack: true,
    startupIncubationSupport: true,
    advancedCertifications: true,
  },
  GLOBAL: {
    aiResumeBuilder: true,
    globalRecognitionProgram: true,
    strategicPartnershipDevelopment: true,
    whiteLabelSolutions: true,
    executiveLeadershipProgram: true,
    impactReportingDashboard: true,
    priorityTechnicalSupport: true,
    annualExcellenceAward: true,
    keynoteSpeakerPriority: true,
    journalChiefEditor: true,
    globalFacultyExchange: true,
    researchGrantWritingSupport: true,
    patentFilingAssistance: true,
    elitePaperAwards: true,
    globalInternshipNetwork: true,
    entrepreneurshipFund: true,
    conferenceTravelGrants: true,
    alumniNetworkAccess: true,
    careerFastTrack: true,
    leadershipDevelopment: true,
  },
}

export const PLAN_BENEFITS: Record<CampusPlan, Record<BenefitType, number>> = {
  SPARK: {
    PRIME_MEMBERSHIPS: 5,
    ACADEMIC_EVENTS: 1,
    CONFERENCE_DISCOUNTS: 5, // 5% discount
    IFDP_SEATS: 10,
    PLAGIARISM_CHECKS: 5,
    RESUME_BUILDER_ACCOUNTS: 5,
    OBE_WORKSHOPS: 0,
    SCHOLARSHIPS: 0,
    CO_HOST_OPPORTUNITIES: 0,
    PAPER_SUBMISSIONS: 3, // Added paper submissions benefit
  },
  RISE: {
    PRIME_MEMBERSHIPS: 10,
    ACADEMIC_EVENTS: 2,
    CONFERENCE_DISCOUNTS: 5,
    IFDP_SEATS: 25,
    PLAGIARISM_CHECKS: 10,
    RESUME_BUILDER_ACCOUNTS: 10,
    OBE_WORKSHOPS: 1,
    SCHOLARSHIPS: 1,
    CO_HOST_OPPORTUNITIES: 0,
    PAPER_SUBMISSIONS: 5, // Added paper submissions benefit
  },
  EXCEL: {
    PRIME_MEMBERSHIPS: 20,
    ACADEMIC_EVENTS: 3,
    CONFERENCE_DISCOUNTS: 10,
    IFDP_SEATS: 50,
    PLAGIARISM_CHECKS: 20,
    RESUME_BUILDER_ACCOUNTS: 20,
    OBE_WORKSHOPS: 2,
    SCHOLARSHIPS: 1,
    CO_HOST_OPPORTUNITIES: 1,
    PAPER_SUBMISSIONS: 10, // Added paper submissions benefit
  },
  GLOBAL: {
    PRIME_MEMBERSHIPS: 30,
    ACADEMIC_EVENTS: 4,
    CONFERENCE_DISCOUNTS: 10,
    IFDP_SEATS: 100,
    PLAGIARISM_CHECKS: 30,
    RESUME_BUILDER_ACCOUNTS: 30,
    OBE_WORKSHOPS: 2,
    SCHOLARSHIPS: 2,
    CO_HOST_OPPORTUNITIES: 2,
    PAPER_SUBMISSIONS: 20, // Added paper submissions benefit
  },
}

export async function checkCampusPartnerAccess(partnerId: string, feature: string): Promise<boolean> {
  const partner = await prisma.campusPartner.findUnique({
    where: { id: partnerId },
    select: { plan: true, status: true },
  })

  if (!partner || partner.status !== "ACTIVE") {
    return false
  }

  const planFeatures = PLAN_FEATURES[partner.plan]
  return planFeatures[feature] === true
}

export async function checkResourceLimit(
  partnerId: string,
  resourceType: BenefitType,
): Promise<{ allowed: boolean; used: number; remaining: number; allocated: number }> {
  const partner = await prisma.campusPartner.findUnique({
    where: { id: partnerId },
    select: { plan: true, status: true },
  })

  if (!partner || partner.status !== "ACTIVE") {
    return { allowed: false, used: 0, remaining: 0, allocated: 0 }
  }

  const now = new Date()
  const benefitUsage = await prisma.benefitUsage.findFirst({
    where: {
      campusPartnerId: partnerId,
      benefitType: resourceType,
      periodStart: { lte: now },
      periodEnd: { gte: now },
    },
  })

  const allocated = PLAN_BENEFITS[partner.plan][resourceType] || 0

  if (!benefitUsage) {
    // Create new benefit tracking for current period
    const periodStart = new Date(now.getFullYear(), 0, 1) // Start of year
    const periodEnd = new Date(now.getFullYear() + 1, 0, 0) // End of year

    await prisma.benefitUsage.create({
      data: {
        campusPartnerId: partnerId,
        benefitType: resourceType,
        allocated,
        used: 0,
        remaining: allocated,
        periodStart,
        periodEnd,
      },
    })

    return {
      allowed: allocated > 0,
      used: 0,
      remaining: allocated,
      allocated,
    }
  }

  const used = benefitUsage.used
  const remaining = allocated - used

  return {
    allowed: remaining > 0,
    used,
    remaining,
    allocated,
  }
}

export async function consumeBenefit(
  partnerId: string,
  resourceType: BenefitType,
  amount = 1,
): Promise<{ success: boolean; error?: string }> {
  const check = await checkResourceLimit(partnerId, resourceType)

  if (!check.allowed) {
    return {
      success: false,
      error: `Benefit limit exceeded. Used: ${check.used}/${check.allocated}`,
    }
  }

  if (check.remaining < amount) {
    return {
      success: false,
      error: `Insufficient benefits. Remaining: ${check.remaining}, Required: ${amount}`,
    }
  }

  const now = new Date()
  await prisma.benefitUsage.updateMany({
    where: {
      campusPartnerId: partnerId,
      benefitType: resourceType,
      periodStart: { lte: now },
      periodEnd: { gte: now },
    },
    data: {
      used: { increment: amount },
      remaining: { decrement: amount },
    },
  })

  return { success: true }
}
