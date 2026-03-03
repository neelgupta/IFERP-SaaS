// This allows the app to run while database migration is pending

interface BenefitCheckResult {
  available: boolean
  allocated: number
  used: number
  remaining: number
  error?: string
}

/**
 * Demo benefit tracking - returns mock data until database is migrated
 */
export async function checkBenefitAvailability(
  campusPartnerId: string,
  benefitType: string,
  required = 1,
): Promise<BenefitCheckResult> {
  // Return mock data for demo
  return {
    available: true,
    allocated: 10,
    used: 2,
    remaining: 8,
  }
}

export async function getBenefitUsageSummary(campusPartnerId: string) {
  // Return mock benefit data
  return [
    {
      benefitType: "ACADEMIC_EVENTS",
      allocated: 3,
      used: 1,
      remaining: 2,
      percentage: 33.33,
    },
    {
      benefitType: "PAPER_SUBMISSIONS",
      allocated: 5,
      used: 2,
      remaining: 3,
      percentage: 40,
    },
  ]
}
