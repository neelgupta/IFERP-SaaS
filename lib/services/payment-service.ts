import prisma from "@/lib/db"
import { calculateTax } from "./tax-service"

export interface PaymentItem {
  type: "registration" | "service"
  name: string
  price: number
  quantity: number
}

export interface PaymentCalculation {
  items: PaymentItem[]
  subtotal: number
  taxAmount: number
  taxRate: number | null
  taxType: string | null
  total: number
  currency: string
}

/**
 * Calculate payment total with tax
 */
export async function calculatePaymentTotal(
  items: PaymentItem[],
  currency: "INR" | "USD",
  country: string,
  registrationType: string,
  organizationId: string,
  userId?: string,
): Promise<PaymentCalculation> {
  // Calculate subtotal
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  // Calculate tax if applicable
  const taxCalculation = await calculateTax(subtotal, country, registrationType, organizationId, userId)

  return {
    items,
    subtotal,
    taxAmount: taxCalculation?.taxAmount || 0,
    taxRate: taxCalculation?.taxRate || null,
    taxType: taxCalculation?.taxType || null,
    total: taxCalculation?.totalAmount || subtotal,
    currency,
  }
}

/**
 * Get pricing for conference registration
 */
export async function getConferencePricing(
  conferenceId: string,
  registrationType: string,
  currency: "INR" | "USD",
  organizationId: string,
) {
  const pricing = await prisma.conferencePricing.findFirst({
    where: {
      conferenceId,
      registrationType,
      isActive: true,
      conference: {
        organizationId, // Validate conference belongs to tenant
      },
    },
  })

  if (!pricing) return null

  const price = currency === "INR" ? pricing.priceINR : pricing.priceUSD

  return {
    ...pricing,
    price,
    currency,
  }
}

/**
 * Get service pricing
 */
export async function getServicePricing(
  serviceKey: string,
  currency: "INR" | "USD",
  organizationId: string,
  conferenceId?: string,
) {
  const service = await prisma.servicePricing.findFirst({
    where: {
      serviceKey,
      isActive: true,
      organizationId, // Filter by tenant
      OR: [{ conferenceId: conferenceId || null }, { conferenceId: null }],
    },
  })

  if (!service) return null

  const price = currency === "INR" ? service.priceINR : service.priceUSD

  return {
    ...service,
    price,
    currency,
  }
}

/**
 * Get enabled payment gateways for currency
 */
export async function getEnabledGateways(currency: "INR" | "USD", organizationId: string) {
  const gateways = await prisma.paymentGatewayConfig.findMany({
    where: {
      isEnabled: true,
      organizationId, // Filter by tenant
      supportedCurrencies: {
        has: currency,
      },
    },
    orderBy: {
      priority: "asc",
    },
  })

  return gateways
}
