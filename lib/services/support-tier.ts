import type { SupportTier, SupportTierInfo, TicketPriority } from "@/lib/types/support"

export function getSupportTier(planName: string): SupportTier {
  switch (planName?.toUpperCase()) {
    case "ENTERPRISE":
      return "TIER_4_ENTERPRISE"
    case "PROFESSIONAL":
      return "TIER_3_PROFESSIONAL"
    case "BASIC":
      return "TIER_2_BASIC"
    default:
      return "TIER_1_SELF_SERVICE"
  }
}

export function getSupportTierInfo(tier: SupportTier): SupportTierInfo {
  const tierConfig: Record<SupportTier, SupportTierInfo> = {
    TIER_1_SELF_SERVICE: {
      tier: "TIER_1_SELF_SERVICE",
      name: "Self-Service",
      allowedPriorities: ["NORMAL"],
      slaHours: { normal: 72 },
      features: ["Knowledge base access", "FAQ section", "Platform status page"],
    },
    TIER_2_BASIC: {
      tier: "TIER_2_BASIC",
      name: "Basic Support",
      allowedPriorities: ["NORMAL"],
      slaHours: { normal: 72 },
      features: [
        "All Self-Service features",
        "Email support ticketing",
        "Normal priority tickets",
        "48-72 hour response time",
        "Public ticket status tracking",
      ],
    },
    TIER_3_PROFESSIONAL: {
      tier: "TIER_3_PROFESSIONAL",
      name: "Priority Support",
      allowedPriorities: ["NORMAL", "HIGH"],
      slaHours: { high: 12, normal: 24 },
      features: [
        "All Basic Support features",
        "High priority tickets",
        "Priority queue placement",
        "24 hour response time",
        "Monthly usage reports",
        "Configuration assistance",
      ],
    },
    TIER_4_ENTERPRISE: {
      tier: "TIER_4_ENTERPRISE",
      name: "Premium Support",
      allowedPriorities: ["NORMAL", "HIGH", "CRITICAL"],
      slaHours: { critical: 4, high: 8, normal: 12 },
      features: [
        "All Professional Support features",
        "Critical priority tickets",
        "4 hour critical response time",
        "Dedicated account manager",
        "Direct contact options",
        "Proactive monitoring",
        "Quarterly business reviews",
        "99.9% uptime SLA",
      ],
    },
  }

  return tierConfig[tier]
}

export function canUsePriority(tier: SupportTier, priority: TicketPriority): boolean {
  const tierInfo = getSupportTierInfo(tier)
  return tierInfo.allowedPriorities.includes(priority)
}

export function getSLADeadline(tier: SupportTier, priority: TicketPriority, createdAt: Date): Date {
  const tierInfo = getSupportTierInfo(tier)
  let hours: number

  if (priority === "CRITICAL" && tierInfo.slaHours.critical) {
    hours = tierInfo.slaHours.critical
  } else if (priority === "HIGH" && tierInfo.slaHours.high) {
    hours = tierInfo.slaHours.high
  } else {
    hours = tierInfo.slaHours.normal
  }

  const deadline = new Date(createdAt)
  deadline.setHours(deadline.getHours() + hours)
  return deadline
}

export function isSLABreached(tier: SupportTier, priority: TicketPriority, createdAt: Date): boolean {
  const deadline = getSLADeadline(tier, priority, createdAt)
  return new Date() > deadline
}
