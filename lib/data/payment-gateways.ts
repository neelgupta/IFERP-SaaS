// Mock data for payment gateways in demo mode

export interface PaymentGateway {
  id: string
  organizationId: string
  name: string
  displayName: string
  supportedCurrencies: string[]
  isEnabled: boolean
  isTestMode: boolean
  priority: number
  merchantId?: string
  apiKey?: string
  apiSecret?: string
  webhookSecret?: string
  settings?: Record<string, any>
  lastTestedAt?: Date
  lastTestStatus?: string
  createdAt: Date
  updatedAt: Date
}

export function getMockPaymentGateways(organizationId: string): PaymentGateway[] {
  const now = new Date()

  return [
    {
      id: "gateway-razorpay",
      organizationId,
      name: "razorpay",
      displayName: "Razorpay",
      supportedCurrencies: ["INR"],
      isEnabled: true,
      isTestMode: true,
      priority: 1,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {
        autoCapture: true,
        paymentMethods: ["card", "upi", "netbanking", "wallet"],
      },
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "gateway-payu",
      organizationId,
      name: "payu",
      displayName: "PayU India",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      isTestMode: true,
      priority: 2,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {
        paymentMethods: ["card", "netbanking", "upi"],
      },
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "gateway-ccavenue",
      organizationId,
      name: "ccavenue",
      displayName: "CCAvenue",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      isTestMode: true,
      priority: 3,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {},
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "gateway-stripe",
      organizationId,
      name: "stripe",
      displayName: "Stripe",
      supportedCurrencies: ["USD", "EUR", "GBP"],
      isEnabled: true,
      isTestMode: true,
      priority: 1,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {
        paymentMethods: ["card"],
        captureMethod: "automatic",
      },
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "gateway-paypal",
      organizationId,
      name: "paypal",
      displayName: "PayPal",
      supportedCurrencies: ["USD", "EUR", "GBP"],
      isEnabled: false,
      isTestMode: true,
      priority: 2,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {
        intent: "CAPTURE",
      },
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "gateway-authorize",
      organizationId,
      name: "authorize",
      displayName: "Authorize.net",
      supportedCurrencies: ["USD"],
      isEnabled: false,
      isTestMode: true,
      priority: 3,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      settings: {},
      lastTestedAt: undefined,
      lastTestStatus: undefined,
      createdAt: now,
      updatedAt: now,
    },
  ]
}

// In-memory store for demo mode updates
const demoGatewayStore: Map<string, PaymentGateway[]> = new Map()

export function getDemoGateways(organizationId: string): PaymentGateway[] {
  if (!demoGatewayStore.has(organizationId)) {
    demoGatewayStore.set(organizationId, getMockPaymentGateways(organizationId))
  }
  return demoGatewayStore.get(organizationId) || []
}

export function updateDemoGateway(
  organizationId: string,
  gatewayId: string,
  updates: Partial<PaymentGateway>,
): PaymentGateway | null {
  const gateways = getDemoGateways(organizationId)
  const index = gateways.findIndex((g) => g.id === gatewayId)

  if (index === -1) return null

  gateways[index] = {
    ...gateways[index],
    ...updates,
    updatedAt: new Date(),
  }

  demoGatewayStore.set(organizationId, gateways)
  return gateways[index]
}

export function getDemoGateway(organizationId: string, gatewayId: string): PaymentGateway | null {
  const gateways = getDemoGateways(organizationId)
  return gateways.find((g) => g.id === gatewayId) || null
}
