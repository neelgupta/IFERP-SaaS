"use client"

import { useCallback } from "react"
import type { CampusPlan, BenefitType, PricingZone } from "@/lib/campus-partner/types"
import { PLAN_FEATURES, PLAN_BENEFITS } from "@/lib/campus-partner/access-control"

// Client-side types for benefit access
export interface BenefitUsage {
  benefitType: BenefitType
  allocated: number
  used: number
  remaining: number
}

export interface CampusPartnerData {
  id: string
  institutionName: string
  plan: CampusPlan
  pricingZone: PricingZone
  status: string
  country: string
}

export interface FacultyData {
  id: string
  name: string
  email: string
  department: string
  campusPartnerId: string
  isActivated: boolean
}

export interface StudentData {
  id: string
  name: string
  email: string
  program: string
  yearOfStudy: number
  campusPartnerId: string
  isActivated: boolean
}

// Feature access hook for client-side feature gating
export function useFeatureAccess(plan: CampusPlan | null) {
  const hasFeature = useCallback(
    (featureKey: string): boolean => {
      if (!plan) return false

      // Check all plans from current plan up to GLOBAL (cumulative features)
      const planOrder: CampusPlan[] = ["SPARK", "RISE", "EXCEL", "GLOBAL"]
      const currentPlanIndex = planOrder.indexOf(plan)

      for (let i = 0; i <= currentPlanIndex; i++) {
        const planFeatures = PLAN_FEATURES[planOrder[i]]
        if (planFeatures && planFeatures[featureKey] === true) {
          return true
        }
      }
      return false
    },
    [plan],
  )

  const getFeatureValue = useCallback(
    (featureKey: string): boolean | number | string | undefined => {
      if (!plan) return undefined

      // Get the value from current plan or lower plans (cumulative)
      const planOrder: CampusPlan[] = ["SPARK", "RISE", "EXCEL", "GLOBAL"]
      const currentPlanIndex = planOrder.indexOf(plan)

      for (let i = currentPlanIndex; i >= 0; i--) {
        const planFeatures = PLAN_FEATURES[planOrder[i]]
        if (planFeatures && planFeatures[featureKey] !== undefined) {
          return planFeatures[featureKey]
        }
      }
      return undefined
    },
    [plan],
  )

  const getDiscount = useCallback(
    (discountKey: string): number => {
      const value = getFeatureValue(discountKey)
      return typeof value === "number" ? value : 0
    },
    [getFeatureValue],
  )

  const getRequiredPlanForFeature = useCallback((featureKey: string): CampusPlan | null => {
    const planOrder: CampusPlan[] = ["SPARK", "RISE", "EXCEL", "GLOBAL"]

    for (const p of planOrder) {
      const planFeatures = PLAN_FEATURES[p]
      if (planFeatures && planFeatures[featureKey] === true) {
        return p
      }
    }
    return null
  }, [])

  return {
    hasFeature,
    getFeatureValue,
    getDiscount,
    getRequiredPlanForFeature,
  }
}

// Benefit allocation hook
export function useBenefitAllocation(plan: CampusPlan | null) {
  const getAllocation = useCallback(
    (benefitType: BenefitType): number => {
      if (!plan) return 0
      return PLAN_BENEFITS[plan][benefitType] || 0
    },
    [plan],
  )

  const getAllocations = useCallback((): Record<BenefitType, number> => {
    if (!plan) {
      return {} as Record<BenefitType, number>
    }
    return PLAN_BENEFITS[plan]
  }, [plan])

  return {
    getAllocation,
    getAllocations,
  }
}

// Feature definitions with metadata for UI display
export const FEATURE_METADATA: Record<
  string,
  {
    name: string
    description: string
    category: "core" | "faculty" | "student" | "research" | "support"
    icon?: string
  }
> = {
  // Core Features
  seedFunding: {
    name: "Seed Funding Support",
    description: "Access to seed funding opportunities for research projects",
    category: "core",
  },
  aiResumeBuilder: {
    name: "AI Resume Builder",
    description: "AI-powered resume building tool for students and faculty",
    category: "core",
  },
  docChat: {
    name: "DocChat",
    description: "AI-powered document chat and analysis",
    category: "core",
  },
  collaborativeCourses: {
    name: "Collaborative Courses",
    description: "Access to collaborative online courses",
    category: "core",
  },
  institutionalBadge: {
    name: "Institutional Badge",
    description: "Official IFERP partner badge for your institution",
    category: "core",
  },
  mou: {
    name: "MOU Partnership",
    description: "Formal Memorandum of Understanding with IFERP",
    category: "core",
  },
  enhancedVisibility: {
    name: "Enhanced Visibility",
    description: "Increased visibility on IFERP platform and events",
    category: "core",
  },
  priorityEventRegistration: {
    name: "Priority Event Registration",
    description: "Early access to event registrations",
    category: "core",
  },
  customWorkshopRequest: {
    name: "Custom Workshop Request",
    description: "Request customized workshops for your institution",
    category: "core",
  },
  customBranding: {
    name: "Custom Branding",
    description: "Custom branding options for your partnership",
    category: "core",
  },
  dedicatedAccountManager: {
    name: "Dedicated Account Manager",
    description: "Personal account manager for your institution",
    category: "support",
  },
  quarterlyMeetings: {
    name: "Quarterly Strategy Meetings",
    description: "Quarterly review and strategy meetings",
    category: "support",
  },
  monthlyStrategySessions: {
    name: "Monthly Strategy Sessions",
    description: "Monthly strategy and planning sessions",
    category: "support",
  },
  priorityTechnicalSupport: {
    name: "Priority Technical Support",
    description: "Priority access to technical support",
    category: "support",
  },

  // Faculty Features
  facultyBookChapterDiscount: {
    name: "Book Chapter Discount",
    description: "Discount on book chapter publications",
    category: "faculty",
  },
  facultyAuthorServicesDiscount: {
    name: "Author Services Discount",
    description: "Discount on author services and editing",
    category: "faculty",
  },
  journalEditorOpportunities: {
    name: "Journal Editor Opportunities",
    description: "Opportunities to serve as journal editor",
    category: "faculty",
  },
  conferenceTrackChair: {
    name: "Conference Track Chair",
    description: "Opportunities to chair conference tracks",
    category: "faculty",
  },
  publicationFastTrack: {
    name: "Publication Fast Track",
    description: "Expedited publication review process",
    category: "faculty",
  },
  keynoteSpeakerPriority: {
    name: "Keynote Speaker Priority",
    description: "Priority consideration for keynote speaking",
    category: "faculty",
  },
  journalChiefEditor: {
    name: "Journal Chief Editor",
    description: "Opportunities to serve as journal chief editor",
    category: "faculty",
  },
  globalFacultyExchange: {
    name: "Global Faculty Exchange",
    description: "International faculty exchange programs",
    category: "faculty",
  },
  researchGrantWritingSupport: {
    name: "Research Grant Writing Support",
    description: "Support for writing research grant applications",
    category: "research",
  },
  patentFilingAssistance: {
    name: "Patent Filing Assistance",
    description: "Assistance with patent filing process",
    category: "research",
  },

  // Student Features
  studentCourseDiscount: {
    name: "Course Discount",
    description: "Discount on IFERP courses",
    category: "student",
  },
  studentPaperAwards: {
    name: "Paper Awards",
    description: "Eligibility for student paper awards",
    category: "student",
  },
  elitePaperAwards: {
    name: "Elite Paper Awards",
    description: "Eligibility for elite paper awards with higher prizes",
    category: "student",
  },
  internationalWebinars: {
    name: "International Webinars",
    description: "Access to international webinars",
    category: "student",
  },
  careerCounseling: {
    name: "Career Counseling",
    description: "Professional career counseling services",
    category: "student",
  },
  internshipOpportunities: {
    name: "Internship Opportunities",
    description: "Access to internship opportunities",
    category: "student",
  },
  globalInternshipNetwork: {
    name: "Global Internship Network",
    description: "Access to global internship network",
    category: "student",
  },
  startupIncubationSupport: {
    name: "Startup Incubation Support",
    description: "Support for student startups",
    category: "student",
  },
  advancedCertifications: {
    name: "Advanced Certifications",
    description: "Access to advanced certification programs",
    category: "student",
  },
  entrepreneurshipFund: {
    name: "Entrepreneurship Fund",
    description: "Access to entrepreneurship funding",
    category: "student",
  },
  conferenceTravelGrants: {
    name: "Conference Travel Grants",
    description: "Grants for conference travel expenses",
    category: "student",
  },
  alumniNetworkAccess: {
    name: "Alumni Network Access",
    description: "Access to IFERP alumni network",
    category: "student",
  },
  careerFastTrack: {
    name: "Career Fast Track",
    description: "Fast-track career development programs",
    category: "student",
  },
  leadershipDevelopment: {
    name: "Leadership Development",
    description: "Leadership development programs",
    category: "student",
  },

  // Research Features
  researchPediaDiscount: {
    name: "ResearchPedia Discount",
    description: "Discount on ResearchPedia services",
    category: "research",
  },
  accreditationSupport: {
    name: "Accreditation Support",
    description: "Support for institutional accreditation",
    category: "research",
  },
  researchCollaborationNetwork: {
    name: "Research Collaboration Network",
    description: "Access to research collaboration network",
    category: "research",
  },
  globalRecognitionProgram: {
    name: "Global Recognition Program",
    description: "Global recognition and awards program",
    category: "research",
  },
  strategicPartnershipDevelopment: {
    name: "Strategic Partnership Development",
    description: "Strategic partnership development support",
    category: "research",
  },
  whiteLabelSolutions: {
    name: "White Label Solutions",
    description: "White label solutions for your institution",
    category: "research",
  },
  executiveLeadershipProgram: {
    name: "Executive Leadership Program",
    description: "Executive leadership development programs",
    category: "research",
  },
  impactReportingDashboard: {
    name: "Impact Reporting Dashboard",
    description: "Dashboard for tracking partnership impact",
    category: "research",
  },
  annualExcellenceAward: {
    name: "Annual Excellence Award",
    description: "Eligibility for annual excellence awards",
    category: "research",
  },
}

// Benefit definitions with metadata
export const BENEFIT_METADATA: Record<
  BenefitType,
  {
    name: string
    description: string
    unit: string
  }
> = {
  PRIME_MEMBERSHIPS: {
    name: "Prime Memberships",
    description: "Premium IFERP memberships for faculty and students",
    unit: "memberships",
  },
  ACADEMIC_EVENTS: {
    name: "Academic Events",
    description: "Free academic events hosted at your institution",
    unit: "events",
  },
  CONFERENCE_DISCOUNTS: {
    name: "Conference Discount",
    description: "Discount on conference registration fees",
    unit: "%",
  },
  IFDP_SEATS: {
    name: "IFDP Seats",
    description: "Seats in Integrated Faculty Development Programs",
    unit: "seats",
  },
  PLAGIARISM_CHECKS: {
    name: "Plagiarism Checks",
    description: "Free plagiarism check credits",
    unit: "checks",
  },
  RESUME_BUILDER_ACCOUNTS: {
    name: "Resume Builder Accounts",
    description: "AI Resume Builder account licenses",
    unit: "accounts",
  },
  OBE_WORKSHOPS: {
    name: "OBE Workshops",
    description: "Outcome-Based Education workshops",
    unit: "workshops",
  },
  SCHOLARSHIPS: {
    name: "Scholarships",
    description: "Scholarship slots for students",
    unit: "scholarships",
  },
  CO_HOST_OPPORTUNITIES: {
    name: "Co-Host Opportunities",
    description: "Conference co-hosting opportunities",
    unit: "events",
  },
  PAPER_SUBMISSIONS: {
    name: "Paper Submissions",
    description: "Free paper submission credits",
    unit: "papers",
  },
}
