import { ORGANIZATION_SUBSCRIPTIONS } from "./organization-subscriptions"
import { SUBSCRIPTION_PLANS } from "./subscription-plans"
import { PLATFORM_MODULES } from "./platform-modules"

export const INVOICES = [
  {
    id: "inv-001",
    organizationId: "default-org-id",
    organizationName: "IFERP",
    subscriptionId: "sub-1",
    amount: 299,
    currency: "USD",
    status: "PAID",
    dueDate: "2025-01-01T00:00:00Z",
    paidAt: "2024-12-28T14:23:00Z",
    stripeInvoiceId: "in_stripe_001",
    lineItems: [
      {
        description: "Professional Plan",
        amount: 299,
        quantity: 1,
      },
    ],
    createdAt: "2024-12-25T00:00:00Z",
  },
  {
    id: "inv-002",
    organizationId: "default-org-id",
    organizationName: "IFERP",
    subscriptionId: "sub-1",
    amount: 299,
    currency: "USD",
    status: "PAID",
    dueDate: "2024-12-01T00:00:00Z",
    paidAt: "2024-11-28T10:15:00Z",
    stripeInvoiceId: "in_stripe_002",
    lineItems: [
      {
        description: "Professional Plan",
        amount: 299,
        quantity: 1,
      },
    ],
    createdAt: "2024-11-25T00:00:00Z",
  },
  {
    id: "inv-003",
    organizationId: "org-ieee",
    organizationName: "IEEE",
    subscriptionId: "sub-2",
    amount: 1029,
    currency: "USD",
    status: "PAID",
    dueDate: "2025-01-15T00:00:00Z",
    paidAt: "2025-01-12T08:45:00Z",
    stripeInvoiceId: "in_stripe_003",
    lineItems: [
      {
        description: "Enterprise Plan",
        amount: 999,
        quantity: 1,
      },
      {
        description: "Additional Admin Users (2)",
        amount: 30,
        quantity: 2,
      },
    ],
    createdAt: "2025-01-10T00:00:00Z",
  },
  {
    id: "inv-004",
    organizationId: "org-acm",
    organizationName: "ACM",
    subscriptionId: "sub-3",
    amount: 299,
    currency: "USD",
    status: "PENDING",
    dueDate: "2025-01-10T00:00:00Z",
    paidAt: null,
    stripeInvoiceId: "in_stripe_004",
    lineItems: [
      {
        description: "Professional Plan",
        amount: 299,
        quantity: 1,
      },
    ],
    createdAt: "2025-01-05T00:00:00Z",
  },
]

export const getOrganizationInvoices = (organizationId: string) => {
  return INVOICES.filter((invoice) => invoice.organizationId === organizationId)
}

export const getInvoicesByStatus = (status: string) => {
  return INVOICES.filter((invoice) => invoice.status === status)
}

export const calculateMRR = () => {
  const activeSubscriptions = ORGANIZATION_SUBSCRIPTIONS.filter((sub) => sub.status === "ACTIVE")
  return activeSubscriptions.reduce((total, sub) => {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === sub.planId)
    if (!plan) return total

    let amount = plan.basePrice

    // Add module costs
    sub.subscribedModules.forEach((moduleId) => {
      const module = PLATFORM_MODULES.find((m) => m.id === moduleId)
      if (module && module.pricingModel === "ADDON") {
        amount += module.price || 0
      }
    })

    return total + amount
  }, 0)
}

export const calculateARR = () => {
  return calculateMRR() * 12
}
