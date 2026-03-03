// Plan-based monitoring limits

export interface MonitoringPlanLimits {
  planId: string
  planName: string
  maxEndpoints: number
  features: {
    criticalOnly: boolean
    customEndpoints: boolean
    alertWebhooks: boolean
    performanceMetrics: boolean
    historicalData: number // days
  }
}

export const MONITORING_PLAN_LIMITS: MonitoringPlanLimits[] = [
  {
    planId: "free",
    planName: "Free",
    maxEndpoints: 3,
    features: {
      criticalOnly: true,
      customEndpoints: false,
      alertWebhooks: false,
      performanceMetrics: false,
      historicalData: 7,
    },
  },
  {
    planId: "starter",
    planName: "Starter",
    maxEndpoints: 5,
    features: {
      criticalOnly: false,
      customEndpoints: false,
      alertWebhooks: true,
      performanceMetrics: false,
      historicalData: 14,
    },
  },
  {
    planId: "professional",
    planName: "Professional",
    maxEndpoints: 15,
    features: {
      criticalOnly: false,
      customEndpoints: false,
      alertWebhooks: true,
      performanceMetrics: true,
      historicalData: 30,
    },
  },
  {
    planId: "enterprise",
    planName: "Enterprise",
    maxEndpoints: -1, // Unlimited
    features: {
      criticalOnly: false,
      customEndpoints: true,
      alertWebhooks: true,
      performanceMetrics: true,
      historicalData: 90,
    },
  },
]

export function getPlanLimits(planId: string): MonitoringPlanLimits {
  return MONITORING_PLAN_LIMITS.find((p) => p.planId === planId) || MONITORING_PLAN_LIMITS[0]
}

export function canAddMoreEndpoints(planId: string, currentCount: number): boolean {
  const limits = getPlanLimits(planId)
  if (limits.maxEndpoints === -1) return true
  return currentCount < limits.maxEndpoints
}

export function getUpgradeSuggestion(planId: string): MonitoringPlanLimits | null {
  const currentIndex = MONITORING_PLAN_LIMITS.findIndex((p) => p.planId === planId)
  if (currentIndex === -1 || currentIndex >= MONITORING_PLAN_LIMITS.length - 1) return null
  return MONITORING_PLAN_LIMITS[currentIndex + 1]
}
