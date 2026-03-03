// Subscription plan definitions
export const SUBSCRIPTION_PLANS = [
  {
    id: "plan-basic",
    name: "BASIC",
    displayName: "Basic Plan",
    description: "Perfect for small conferences and getting started",
    basePrice: 99,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      conferenceManagementModule: true,
      maxConferencesPerYear: 3,
      maxSubmissionsPerConference: 500,
      maxReviewers: 50,
      storageGB: 10,
      includedAdminUsers: 2,
      pricePerAdditionalAdmin: 20,
      includedReviewers: 50,
      pricePerAdditionalReviewer: 5,
      customDomain: false,
      whiteLabelTier: "NONE",
      apiAccess: false,
      ssoIntegration: false,
      prioritySupport: false,
    },
    createdAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "plan-professional",
    name: "PROFESSIONAL",
    displayName: "Professional Plan",
    description: "For growing organizations running multiple conferences",
    basePrice: 299,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      conferenceManagementModule: true,
      maxConferencesPerYear: 10,
      maxSubmissionsPerConference: 2000,
      maxReviewers: 200,
      storageGB: 50,
      includedAdminUsers: 5,
      pricePerAdditionalAdmin: 20,
      includedReviewers: 200,
      pricePerAdditionalReviewer: 5,
      customDomain: true,
      whiteLabelTier: "BASIC",
      whiteLabelPrice: 100,
      apiAccess: false,
      ssoIntegration: false,
      prioritySupport: true,
    },
    createdAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "plan-enterprise",
    name: "ENTERPRISE",
    displayName: "Enterprise Plan",
    description: "Unlimited scale with premium features and dedicated support",
    basePrice: 999,
    billingCycle: "MONTHLY",
    isActive: true,
    features: {
      conferenceManagementModule: true,
      maxConferencesPerYear: -1, // Unlimited
      maxSubmissionsPerConference: -1, // Unlimited
      maxReviewers: -1, // Unlimited
      storageGB: 500,
      includedAdminUsers: 10,
      pricePerAdditionalAdmin: 15,
      includedReviewers: -1, // Unlimited
      pricePerAdditionalReviewer: 0,
      customDomain: true,
      whiteLabelTier: "PREMIUM",
      whiteLabelPrice: 0, // Included
      apiAccess: true,
      ssoIntegration: true,
      prioritySupport: true,
      dedicatedAccountManager: true,
      slaGuarantee: "99.9%",
    },
    createdAt: "2024-01-01T00:00:00Z",
  },
]

export const getSubscriptionPlan = (planId: string) => {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === planId)
}

export const getSubscriptionPlanByName = (name: string) => {
  return SUBSCRIPTION_PLANS.find((plan) => plan.name === name)
}
