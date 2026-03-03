import prisma from "@/lib/db"

export interface TaxCalculation {
  baseAmount: number
  taxAmount: number
  totalAmount: number
  taxRate: number
  taxType: string
  breakdown?: {
    cgst?: number
    sgst?: number
    igst?: number
  }
}

export interface TaxConfig {
  country: string
  taxName: string
  taxRate: number
  isInclusive: boolean
  isEnabled: boolean
  studentExemption?: boolean
  eduInstitutionExemption?: boolean
}

/**
 * Calculate GST (India)
 */
export function calculateGST(amount: number, rate: number, isInclusive = false, isInterstate = false): TaxCalculation {
  let baseAmount: number
  let taxAmount: number
  let totalAmount: number

  if (isInclusive) {
    // Amount includes tax, extract base amount
    totalAmount = amount
    baseAmount = amount / (1 + rate / 100)
    taxAmount = amount - baseAmount
  } else {
    // Tax is additive
    baseAmount = amount
    taxAmount = amount * (rate / 100)
    totalAmount = amount + taxAmount
  }

  const breakdown = isInterstate
    ? {
        // Interstate: IGST
        igst: taxAmount,
      }
    : {
        // Intrastate: CGST + SGST
        cgst: taxAmount / 2,
        sgst: taxAmount / 2,
      }

  return {
    baseAmount,
    taxAmount,
    totalAmount,
    taxRate: rate,
    taxType: "GST",
    breakdown,
  }
}

/**
 * Check if user is eligible for tax exemption
 */
export async function isEligibleForExemption(
  userId: string,
  registrationType: string,
  country: string,
  organizationId: string,
): Promise<boolean> {
  try {
    const taxConfig = await prisma.taxConfig.findUnique({
      where: {
        country,
        organizationId, // Filter by tenant
      },
    })

    if (!taxConfig) return false

    // Student exemption
    if (registrationType === "student" && taxConfig.studentExemption) {
      return true
    }

    return false
  } catch (error) {
    console.error("[v0] Error checking tax exemption:", error)
    return false
  }
}

/**
 * Get tax configuration for country
 */
export async function getTaxConfig(country: string, organizationId: string): Promise<TaxConfig | null> {
  try {
    const config = await prisma.taxConfig.findUnique({
      where: {
        country,
        organizationId, // Filter by tenant
      },
    })

    if (!config) return null

    return {
      country: config.country,
      taxName: config.taxName,
      taxRate: config.taxRate,
      isInclusive: config.isInclusive,
      isEnabled: config.isEnabled,
      studentExemption: config.studentExemption,
      eduInstitutionExemption: config.eduInstitutionExemption,
    }
  } catch (error) {
    console.error("[v0] Error fetching tax config:", error)
    return null
  }
}

/**
 * Calculate tax for checkout
 */
export async function calculateTax(
  amount: number,
  country: string,
  registrationType: string,
  organizationId: string,
  userId?: string,
): Promise<TaxCalculation | null> {
  const taxConfig = await getTaxConfig(country, organizationId)

  if (!taxConfig || !taxConfig.isEnabled) {
    return null
  }

  // Check exemptions
  if (userId && (await isEligibleForExemption(userId, registrationType, country, organizationId))) {
    return null
  }

  // Calculate based on tax type
  if (taxConfig.taxName === "GST") {
    return calculateGST(amount, taxConfig.taxRate, taxConfig.isInclusive)
  }

  return null
}

/**
 * Format tax breakdown for display
 */
export function formatTaxBreakdown(calculation: TaxCalculation): string {
  if (!calculation.breakdown) {
    return `${calculation.taxType} @ ${calculation.taxRate}%: ${calculation.taxAmount.toFixed(2)}`
  }

  if (calculation.breakdown.igst !== undefined) {
    return `IGST @ ${calculation.taxRate}%: ${calculation.breakdown.igst.toFixed(2)}`
  }

  if (calculation.breakdown.cgst !== undefined && calculation.breakdown.sgst !== undefined) {
    const halfRate = calculation.taxRate / 2
    return `CGST @ ${halfRate}%: ${calculation.breakdown.cgst.toFixed(2)}\nSGST @ ${halfRate}%: ${calculation.breakdown.sgst.toFixed(2)}`
  }

  return ""
}
