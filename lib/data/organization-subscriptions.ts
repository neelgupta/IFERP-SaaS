export const ORGANIZATION_SUBSCRIPTIONS = [
  {
    id: "sub-1",
    organizationId: "default-org-id",
    organizationName: "IFERP",
    planId: "plan-professional",
    planName: "PROFESSIONAL",
    status: "ACTIVE",
    trialEndsAt: null,
    currentPeriodStart: "2024-12-01T00:00:00Z",
    currentPeriodEnd: "2025-01-01T00:00:00Z",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: "sub_stripe_1",
    subscribedModules: ["module-cms"],
    createdAt: "2024-01-15T00:00:00Z",
    updatedAt: "2024-12-01T00:00:00Z",
  },
  {
    id: "sub-2",
    organizationId: "org-ieee",
    organizationName: "IEEE",
    planId: "plan-enterprise",
    planName: "ENTERPRISE",
    status: "ACTIVE",
    trialEndsAt: null,
    currentPeriodStart: "2024-12-15T00:00:00Z",
    currentPeriodEnd: "2025-01-15T00:00:00Z",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: "sub_stripe_2",
    subscribedModules: ["module-cms"],
    createdAt: "2024-03-20T00:00:00Z",
    updatedAt: "2024-12-15T00:00:00Z",
  },
  {
    id: "sub-3",
    organizationId: "org-acm",
    organizationName: "ACM",
    planId: "plan-professional",
    planName: "PROFESSIONAL",
    status: "ACTIVE",
    trialEndsAt: null,
    currentPeriodStart: "2024-12-10T00:00:00Z",
    currentPeriodEnd: "2025-01-10T00:00:00Z",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: "sub_stripe_3",
    subscribedModules: ["module-cms"],
    createdAt: "2024-02-10T00:00:00Z",
    updatedAt: "2024-12-10T00:00:00Z",
  },
  {
    id: "sub-4",
    organizationId: "org-springer",
    organizationName: "Springer",
    planId: "plan-enterprise",
    planName: "ENTERPRISE",
    status: "ACTIVE",
    trialEndsAt: null,
    currentPeriodStart: "2024-12-20T00:00:00Z",
    currentPeriodEnd: "2025-01-20T00:00:00Z",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: "sub_stripe_4",
    subscribedModules: ["module-cms"],
    createdAt: "2024-04-01T00:00:00Z",
    updatedAt: "2024-12-20T00:00:00Z",
  },
  {
    id: "sub-5",
    organizationId: "org-stanford",
    organizationName: "Stanford University",
    planId: "plan-basic",
    planName: "BASIC",
    status: "TRIAL",
    trialEndsAt: "2025-01-24T00:00:00Z",
    currentPeriodStart: "2025-01-10T00:00:00Z",
    currentPeriodEnd: "2025-01-24T00:00:00Z",
    cancelAtPeriodEnd: false,
    stripeSubscriptionId: null,
    subscribedModules: ["module-cms"],
    createdAt: "2025-01-10T00:00:00Z",
    updatedAt: "2025-01-10T00:00:00Z",
  },
]

export const getOrganizationSubscription = (organizationId: string) => {
  return ORGANIZATION_SUBSCRIPTIONS.find((sub) => sub.organizationId === organizationId)
}

export const getSubscriptionsByPlan = (planId: string) => {
  return ORGANIZATION_SUBSCRIPTIONS.filter((sub) => sub.planId === planId)
}

export const getActiveSubscriptions = () => {
  return ORGANIZATION_SUBSCRIPTIONS.filter((sub) => sub.status === "ACTIVE")
}

export const getTrialSubscriptions = () => {
  return ORGANIZATION_SUBSCRIPTIONS.filter((sub) => sub.status === "TRIAL")
}
