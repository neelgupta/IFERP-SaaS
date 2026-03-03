/**
 * Type definitions for multi-tenant system
 */

export type SubscriptionPlan = "BASIC" | "PRO" | "ENTERPRISE"

export type OrgStatus = "TRIAL" | "ACTIVE" | "SUSPENDED" | "CANCELLED" | "EXPIRED"

export interface Organization {
  id: string
  name: string
  slug: string
  subdomain: string
  primaryDomain: string | null
  domainVerified: boolean
  brandName: string
  logoUrl: string | null
  faviconUrl: string | null
  primaryColor: string
  secondaryColor: string
  accentColor: string | null
  supportEmail: string
  contactEmail: string
  phone: string | null
  address: string | null
  plan: SubscriptionPlan
  status: OrgStatus
  trialEndsAt: Date | null
  subscriptionStartedAt: Date | null
  subscriptionEndsAt: Date | null
  enabledFeatures: string[]
  maxConferences: number
  maxUsers: number
  maxSubmissions: number
  maxStorageGB: number
  timezone: string
  locale: string
  currency: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  lastActivityAt: Date | null
}

export interface PlanLimits {
  conferences: number
  users: number
  submissions: number
  storageGB: number
}

export interface PlanFeatures {
  submissions: boolean
  reviews: boolean
  payments: boolean
  plagiarism: boolean
  certificates: boolean
  sessions: boolean
  analytics: boolean
  apiAccess: boolean
}

export const PLAN_CONFIG: Record<SubscriptionPlan, { limits: PlanLimits; features: PlanFeatures }> = {
  BASIC: {
    limits: {
      conferences: 5,
      users: 100,
      submissions: 500,
      storageGB: 10,
    },
    features: {
      submissions: true,
      reviews: true,
      payments: true,
      plagiarism: false,
      certificates: false,
      sessions: false,
      analytics: true,
      apiAccess: false,
    },
  },
  PRO: {
    limits: {
      conferences: 25,
      users: 500,
      submissions: 5000,
      storageGB: 50,
    },
    features: {
      submissions: true,
      reviews: true,
      payments: true,
      plagiarism: true,
      certificates: true,
      sessions: true,
      analytics: true,
      apiAccess: true,
    },
  },
  ENTERPRISE: {
    limits: {
      conferences: 999999,
      users: 999999,
      submissions: 999999,
      storageGB: 999999,
    },
    features: {
      submissions: true,
      reviews: true,
      payments: true,
      plagiarism: true,
      certificates: true,
      sessions: true,
      analytics: true,
      apiAccess: true,
    },
  },
}
