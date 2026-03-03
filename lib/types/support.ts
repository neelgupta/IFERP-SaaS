// Support System Types

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED"
export type TicketPriority = "NORMAL" | "HIGH" | "CRITICAL"
export type TicketCategory = "BILLING" | "TECHNICAL" | "FEATURE_REQUEST" | "BUG_REPORT" | "OTHER"

export interface SupportTicket {
  id: string
  organizationId: string
  organizationName: string
  userId: string
  userEmail: string
  subject: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  assignedTo?: string
  createdAt: string
  updatedAt: string
  resolvedAt?: string
}

export interface TicketMessage {
  id: string
  ticketId: string
  userEmail: string
  message: string
  isInternalNote: boolean
  createdAt: string
}

export interface AuditLog {
  id: string
  organizationId?: string
  userId?: string
  userEmail?: string
  action: string
  resourceType: string
  resourceId?: string
  oldValues?: Record<string, any>
  newValues?: Record<string, any>
  ipAddress?: string
  userAgent?: string
  createdAt: string
}

export interface KBCategory {
  id: string
  name: string
  slug: string
  description?: string
  parentId?: string
  displayOrder: number
  createdAt: string
}

export interface KBArticle {
  id: string
  title: string
  slug: string
  content: string
  categoryId: string
  tags: string[]
  views: number
  helpfulCount: number
  notHelpfulCount: number
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export type AlertType =
  | "USAGE_THRESHOLD"
  | "PAYMENT_FAILED"
  | "TRIAL_ENDING"
  | "HIGH_ERROR_RATE"
  | "LOW_ACTIVITY"
  | "UPSELL_OPPORTUNITY"

export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL"

export interface PlatformAlert {
  id: string
  organizationId?: string
  organizationName?: string
  alertType: AlertType
  severity: AlertSeverity
  message: string
  thresholdValue?: number
  currentValue?: number
  isResolved: boolean
  resolvedAt?: string
  createdAt: string
}

export interface HealthMetrics {
  id: string
  organizationId: string
  metricDate: string
  performanceScore: number
  reliabilityScore: number
  engagementScore: number
  supportScore: number
  overallHealthScore: number
  errorCount: number
  avgResponseTimeMs: number
  activeUsers: number
  openTickets: number
  createdAt: string
}

export type SupportTier = "TIER_1_SELF_SERVICE" | "TIER_2_BASIC" | "TIER_3_PROFESSIONAL" | "TIER_4_ENTERPRISE"

export interface SupportTierInfo {
  tier: SupportTier
  name: string
  allowedPriorities: TicketPriority[]
  slaHours: { critical?: number; high?: number; normal: number }
  features: string[]
}
