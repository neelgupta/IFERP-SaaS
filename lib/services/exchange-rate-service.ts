// Exchange rate management service
import prisma from "@/lib/db"

export interface ExchangeRateData {
  fromCurrency: string
  toCurrency: string
  rate: number
  source: "manual" | "api"
  apiProvider?: string
  updatedBy?: string
  notes?: string
  createdAt: Date
  organizationId: string
}

/**
 * Get current exchange rate for USD to INR
 */
export async function getCurrentExchangeRate(organizationId: string): Promise<number> {
  try {
    const latestRate = await prisma.exchangeRate.findFirst({
      where: {
        organizationId,
        fromCurrency: "USD",
        toCurrency: "INR",
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return latestRate?.rate || 83.0
  } catch (error) {
    console.error("[v0] Error fetching exchange rate:", error)
    return 83.0
  }
}

/**
 * Convert currency using current exchange rate
 */
export async function convertCurrency(
  organizationId: string,
  amount: number,
  fromCurrency: "USD" | "INR",
  toCurrency: "USD" | "INR",
): Promise<{ convertedAmount: number; rate: number }> {
  if (fromCurrency === toCurrency) {
    return { convertedAmount: amount, rate: 1 }
  }

  const rate = await getCurrentExchangeRate(organizationId)

  if (fromCurrency === "USD" && toCurrency === "INR") {
    return {
      convertedAmount: amount * rate,
      rate,
    }
  } else {
    return {
      convertedAmount: amount / rate,
      rate: 1 / rate,
    }
  }
}

/**
 * Calculate exchange rate with markup
 */
export function applyMarkup(rate: number, markupPercentage: number): number {
  return rate * (1 + markupPercentage / 100)
}

/**
 * Check if rate change exceeds threshold
 */
export function exceedsThreshold(oldRate: number, newRate: number, thresholdPercentage: number): boolean {
  const change = Math.abs((newRate - oldRate) / oldRate) * 100
  return change > thresholdPercentage
}

/**
 * Format exchange rate for display
 */
export function formatExchangeRate(rate: number, decimals = 2): string {
  return rate.toFixed(decimals)
}

/**
 * Get exchange rate history
 */
export async function getExchangeRateHistory(organizationId: string, limit = 30) {
  return await prisma.exchangeRate.findMany({
    where: {
      organizationId,
      fromCurrency: "USD",
      toCurrency: "INR",
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
  })
}

/**
 * Save manual exchange rate (admin action)
 */
export async function saveManualExchangeRate(
  organizationId: string,
  rate: number,
  adminEmail: string,
  notes?: string,
): Promise<void> {
  console.log("[v0] Saving manual exchange rate:", { organizationId, rate, adminEmail })

  await prisma.exchangeRate.create({
    data: {
      organizationId,
      fromCurrency: "USD",
      toCurrency: "INR",
      rate,
      source: "manual",
      updatedBy: adminEmail,
      notes,
    },
  })
}

/**
 * Fetch real exchange rate from Exchangerate-API
 */
export async function fetchAPIRate(provider: string, apiKey?: string): Promise<number | null> {
  try {
    if (!apiKey) {
      console.warn("[v0] No API key provided for exchange rate provider:", provider)
      return null
    }

    if (provider !== "exchangerate-api") {
      console.warn("[v0] Unsupported exchange rate provider:", provider)
      return null
    }

    const apiUrl = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`
    console.log("[v0] Fetching exchange rate from API:", apiUrl)

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      console.error("[v0] API request failed:", response.status, response.statusText)
      return null
    }

    const data = await response.json()

    // exchangerate-api response format:
    // { base_code: "USD", conversion_rates: { INR: 83.5, ... } }
    if (data?.conversion_rates?.INR) {
      const rate = data.conversion_rates.INR
      console.log("[v0] Exchange rate fetched successfully:", rate)
      return rate
    } else {
      console.error("[v0] Invalid API response format:", data)
      return null
    }
  } catch (error) {
    console.error("[v0] Error fetching exchange rate from API:", error)
    return null
  }
}

/**
 * Fetch and store rate from API with markup and threshold checks
 */
export async function fetchAndStoreAPIRate(
  organizationId: string,
  apiKey: string,
  markupPercentage = 0,
  changeThreshold = 0,
  requireApproval = true,
): Promise<{ success: boolean; rate?: number; message: string }> {
  try {
    console.log("[v0] Fetching exchange rate from API for org:", organizationId)

    // Fetch current rate from API
    const apiRate = await fetchAPIRate("exchangerate-api", apiKey)

    if (!apiRate) {
      return {
        success: false,
        message: "Failed to fetch rate from API. Check your API key.",
      }
    }

    console.log("[v0] API rate fetched:", apiRate)

    // Get current rate from DB
    const currentRate = await getCurrentExchangeRate(organizationId)
    console.log("[v0] Current rate in DB:", currentRate)

    // Check if change exceeds threshold
    if (currentRate && changeThreshold > 0) {
      const exceedsThresh = exceedsThreshold(currentRate, apiRate, changeThreshold)
      console.log("[v0] Change threshold check:", {
        exceeds: exceedsThresh,
        threshold: changeThreshold,
        change: Math.abs((apiRate - currentRate) / currentRate) * 100,
      })

      if (!exceedsThresh && currentRate !== 83.0) {
        // Default rate hasn't changed enough to update
        return {
          success: true,
          rate: currentRate,
          message: `Rate change (${Math.abs(((apiRate - currentRate) / currentRate) * 100).toFixed(2)}%) does not exceed threshold (${changeThreshold}%)`,
        }
      }
    }

    // Apply markup
    const finalRate = markupPercentage > 0 ? applyMarkup(apiRate, markupPercentage) : apiRate
    console.log("[v0] Final rate after markup:", finalRate)

    // Store in database
    await prisma.exchangeRate.create({
      data: {
        organizationId,
        fromCurrency: "USD",
        toCurrency: "INR",
        rate: finalRate,
        source: "api",
        apiProvider: "exchangerate-api",
        notes: `API rate: ${apiRate}, Markup: ${markupPercentage}%`,
      },
    })

    console.log("[v0] Exchange rate stored successfully")

    return {
      success: true,
      rate: finalRate,
      message: "Exchange rate updated successfully",
    }
  } catch (error) {
    console.error("[v0] Error fetching and storing API rate:", error)
    return {
      success: false,
      message: "Error updating exchange rate: " + String(error),
    }
  }
}

/**
 * Get exchange rate configuration
 */
export async function getExchangeRateConfig(organizationId: string) {
  const config = await prisma.exchangeRateConfig.findFirst({
    where: { organizationId },
  })
  return (
    config || {
      managementMode: "manual",
      requireApproval: true,
    }
  )
}

/**
 * Update exchange rate configuration
 */
export async function updateExchangeRateConfig(
  organizationId: string,
  data: {
    managementMode?: string
    apiProvider?: string
    apiKey?: string
    updateFrequency?: string
    updateTime?: string
    markupPercentage?: number
    changeThreshold?: number
    requireApproval?: boolean
  },
) {
  const existing = await prisma.exchangeRateConfig.findFirst({
    where: { organizationId },
  })

  if (existing) {
    return await prisma.exchangeRateConfig.update({
      where: { id: existing.id },
      data,
    })
  } else {
    return await prisma.exchangeRateConfig.create({
      data: {
        organizationId,
        managementMode: data.managementMode || "manual",
        ...data,
      },
    })
  }
}
