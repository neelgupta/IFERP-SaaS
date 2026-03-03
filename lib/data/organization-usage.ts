export const ORGANIZATION_USAGE = [
  {
    organizationId: "default-org-id",
    organizationName: "IFERP",
    planId: "plan-professional",
    usage: {
      conferences: {
        current: 7,
        limit: 10,
        percentage: 70,
      },
      submissions: {
        current: 1245,
        limit: 2000,
        percentage: 62,
      },
      storage: {
        current: 32,
        limit: 50,
        percentage: 64,
        unit: "GB",
      },
      adminUsers: {
        current: 5,
        limit: 5,
        percentage: 100,
      },
      reviewers: {
        current: 142,
        limit: 200,
        percentage: 71,
      },
    },
    lastUpdated: "2025-01-10T10:30:00Z",
  },
  {
    organizationId: "org-ieee",
    organizationName: "IEEE",
    planId: "plan-enterprise",
    usage: {
      conferences: {
        current: 15,
        limit: -1, // Unlimited
        percentage: 0,
      },
      submissions: {
        current: 5240,
        limit: -1, // Unlimited
        percentage: 0,
      },
      storage: {
        current: 180,
        limit: 500,
        percentage: 36,
        unit: "GB",
      },
      adminUsers: {
        current: 12,
        limit: 10,
        percentage: 120,
        overage: 2,
      },
      reviewers: {
        current: 450,
        limit: -1, // Unlimited
        percentage: 0,
      },
    },
    lastUpdated: "2025-01-10T10:30:00Z",
  },
  {
    organizationId: "org-acm",
    organizationName: "ACM",
    planId: "plan-professional",
    usage: {
      conferences: {
        current: 9,
        limit: 10,
        percentage: 90,
      },
      submissions: {
        current: 1850,
        limit: 2000,
        percentage: 93,
      },
      storage: {
        current: 45,
        limit: 50,
        percentage: 90,
        unit: "GB",
      },
      adminUsers: {
        current: 5,
        limit: 5,
        percentage: 100,
      },
      reviewers: {
        current: 195,
        limit: 200,
        percentage: 98,
      },
    },
    lastUpdated: "2025-01-10T10:30:00Z",
  },
  {
    organizationId: "org-springer",
    organizationName: "Springer",
    planId: "plan-enterprise",
    usage: {
      conferences: {
        current: 22,
        limit: -1,
        percentage: 0,
      },
      submissions: {
        current: 8500,
        limit: -1,
        percentage: 0,
      },
      storage: {
        current: 320,
        limit: 500,
        percentage: 64,
        unit: "GB",
      },
      adminUsers: {
        current: 8,
        limit: 10,
        percentage: 80,
      },
      reviewers: {
        current: 680,
        limit: -1,
        percentage: 0,
      },
    },
    lastUpdated: "2025-01-10T10:30:00Z",
  },
  {
    organizationId: "org-stanford",
    organizationName: "Stanford University",
    planId: "plan-basic",
    usage: {
      conferences: {
        current: 1,
        limit: 3,
        percentage: 33,
      },
      submissions: {
        current: 85,
        limit: 500,
        percentage: 17,
      },
      storage: {
        current: 2.5,
        limit: 10,
        percentage: 25,
        unit: "GB",
      },
      adminUsers: {
        current: 2,
        limit: 2,
        percentage: 100,
      },
      reviewers: {
        current: 20,
        limit: 50,
        percentage: 40,
      },
    },
    lastUpdated: "2025-01-10T10:30:00Z",
  },
]

export const getOrganizationUsage = (organizationId: string) => {
  return ORGANIZATION_USAGE.find((usage) => usage.organizationId === organizationId)
}

export const getOrganizationsNearLimits = (threshold = 90) => {
  return ORGANIZATION_USAGE.filter((org) => {
    return Object.values(org.usage).some((resource: any) => resource.percentage >= threshold)
  })
}
