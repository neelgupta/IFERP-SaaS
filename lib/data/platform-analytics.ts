import { ORGANIZATION_SUBSCRIPTIONS } from "./organization-subscriptions"
import { SUBSCRIPTION_PLANS } from "./subscription-plans"

export const PLATFORM_ANALYTICS = {
  overview: {
    totalOrganizations: 25,
    activeOrganizations: 18,
    trialOrganizations: 5,
    suspendedOrganizations: 2,
    newThisMonth: 4,
    churnedThisMonth: 1,
  },
  planDistribution: [
    { planName: "BASIC", count: 10, percentage: 40, revenue: 990 },
    { planName: "PROFESSIONAL", count: 8, percentage: 32, revenue: 2392 },
    { planName: "ENTERPRISE", count: 7, percentage: 28, revenue: 6993 },
  ],
  moduleAdoption: [
    { moduleName: "Conference Management System", subscriptions: 25, percentage: 100 },
    { moduleName: "Campus Partner Program", subscriptions: 0, percentage: 0 },
    { moduleName: "Journal Management System", subscriptions: 0, percentage: 0 },
  ],
  revenueByMonth: [
    { month: "Jul 2024", revenue: 8500 },
    { month: "Aug 2024", revenue: 9200 },
    { month: "Sep 2024", revenue: 9800 },
    { month: "Oct 2024", revenue: 10500 },
    { month: "Nov 2024", revenue: 11200 },
    { month: "Dec 2024", revenue: 12450 },
  ],
  churnRate: [
    { month: "Jul 2024", rate: 2.5 },
    { month: "Aug 2024", rate: 3.1 },
    { month: "Sep 2024", rate: 1.8 },
    { month: "Oct 2024", rate: 2.2 },
    { month: "Nov 2024", rate: 1.5 },
    { month: "Dec 2024", rate: 0.8 },
  ],
  trialConversion: {
    totalTrials: 12,
    converted: 8,
    conversionRate: 67,
    inProgress: 4,
  },
}

export const getRevenueBreakdown = () => {
  const planRevenue = ORGANIZATION_SUBSCRIPTIONS.filter((sub) => sub.status === "ACTIVE").reduce(
    (acc, sub) => {
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === sub.planId)
      if (!plan) return acc

      const existing = acc.find((item) => item.planName === plan.name)
      if (existing) {
        existing.count++
        existing.revenue += plan.basePrice
      } else {
        acc.push({
          planName: plan.name,
          count: 1,
          revenue: plan.basePrice,
        })
      }
      return acc
    },
    [] as Array<{ planName: string; count: number; revenue: number }>,
  )

  return planRevenue
}
