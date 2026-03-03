/**
 * Messaging Audit Logger
 * Logs all messaging activities for compliance and monitoring
 */

import { sql } from "@/lib/db"

export type AuditAction =
  | "MESSAGE_SENT"
  | "MESSAGE_READ"
  | "MESSAGE_DELETED"
  | "THREAD_CREATED"
  | "THREAD_CLOSED"
  | "THREAD_ARCHIVED"
  | "THREAD_ASSIGNED"
  | "CONTACT_VIOLATION_ATTEMPT"
  | "CONTACT_VIOLATION_BLOCKED"
  | "DATA_ACCESS"
  | "UNMASKED_VIEW"
  | "EXPORT_DATA"
  | "SETTINGS_UPDATED"
  | "MASKING_DISABLED"
  | "MASKING_ENABLED"
  | "USER_ADDED"
  | "USER_REMOVED"
  | "USER_PERMISSION_CHANGED"
  | "CAMPAIGN_CREATED"
  | "CAMPAIGN_SENT"
  | "CAMPAIGN_DELETED"
  | "CAMPAIGN_SCHEDULED"
  | "TEMPLATE_CREATED"
  | "TEMPLATE_UPDATED"
  | "GROUP_CREATED"
  | "NEWSLETTER_SETTINGS_VIEWED"
  | "USER_LOGIN"
  | "USER_LOGOUT"
  | "DATA_SYNC"

export type AuditSeverity = "INFO" | "WARNING" | "HIGH" | "CRITICAL"

export interface AuditLogEntry {
  organizationId: string
  userId?: string
  userName?: string
  userRole?: string
  action: AuditAction
  severity?: AuditSeverity
  resourceType?: string
  resourceId?: string
  details?: Record<string, unknown>
  violationType?: string
  violationContent?: string
  ipAddress?: string
  userAgent?: string
}

/**
 * Log an audit event
 * Fixed INSERT to use actual database column names
 */
export async function logAuditEvent(entry: AuditLogEntry): Promise<string> {
  try {
    const logId = `audit_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

    await sql`
      INSERT INTO "MessagingAuditLog" (
        "id", "organizationId", "userId", "userName", "userRole",
        "action", "severity", "resourceType", "resourceId", "details",
        "violationType", "violationContent", "ipAddress", "userAgent", "createdAt"
      ) VALUES (
        ${logId}, 
        ${entry.organizationId}, 
        ${entry.userId || "system"}, 
        ${entry.userName || "System"}, 
        ${entry.userRole || "SYSTEM"},
        ${entry.action}, 
        ${entry.severity || "INFO"}, 
        ${entry.resourceType || null}, 
        ${entry.resourceId || null}, 
        ${entry.details ? JSON.stringify(entry.details) : null}::jsonb,
        ${entry.violationType || null}, 
        ${entry.violationContent || null},
        ${entry.ipAddress || null}, 
        ${entry.userAgent || null}, 
        NOW()
      )
    `

    return logId
  } catch (error) {
    console.error("[Audit Logger] Failed to log event:", error)
    // Don't throw - audit logging should not break main functionality
    return ""
  }
}

/**
 * Log a contact violation attempt
 */
export async function logContactViolation(params: {
  organizationId: string
  userId: string
  userName: string
  userEmail?: string
  threadId?: string
  messageDraftContent?: string
  violationType: string
  detectedContent: string
  detectionPattern?: string
  wasBlocked: boolean
  ipAddress?: string
  userAgent?: string
}): Promise<string> {
  try {
    const violationId = `violation_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

    await sql`
      INSERT INTO "MessagingContactViolation" (
        "id", "organizationId", "userId", "userName", "userEmail",
        "threadId", "messageDraftContent", "violationType", "detectedContent",
        "detectionPattern", "wasBlocked", "createdAt"
      ) VALUES (
        ${violationId}, ${params.organizationId}, ${params.userId}, ${params.userName},
        ${params.userEmail || null}, ${params.threadId || null}, ${params.messageDraftContent || null},
        ${params.violationType}, ${params.detectedContent}, ${params.detectionPattern || null},
        ${params.wasBlocked}, NOW()
      )
    `

    await logAuditEvent({
      organizationId: params.organizationId,
      userId: params.userId,
      userName: params.userName,
      action: params.wasBlocked ? "CONTACT_VIOLATION_BLOCKED" : "CONTACT_VIOLATION_ATTEMPT",
      resourceType: "MESSAGE",
      resourceId: params.threadId,
      severity: "HIGH",
      violationType: params.violationType,
      violationContent: params.detectedContent,
      details: {
        violationId,
        wasBlocked: params.wasBlocked,
        detectionPattern: params.detectionPattern,
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    })

    return violationId
  } catch (error) {
    console.error("[Audit Logger] Failed to log violation:", error)
    return ""
  }
}

/**
 * Log message sent event
 */
export async function logMessageSent(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  threadId: string
  messageId: string
  recipientName: string
  paperId?: string
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "MESSAGE_SENT",
    resourceType: "MESSAGE",
    resourceId: params.messageId,
    severity: "INFO",
    details: {
      threadId: params.threadId,
      recipientName: params.recipientName,
      paperId: params.paperId,
    },
  })
}

/**
 * Log data access (viewing unmasked info)
 */
export async function logDataAccess(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  accessType: "UNMASKED_VIEW" | "EXPORT_DATA" | "DATA_ACCESS"
  resourceType: string
  resourceId: string
  details?: Record<string, unknown>
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: params.accessType,
    resourceType: params.resourceType,
    resourceId: params.resourceId,
    severity: "INFO",
    details: params.details,
  })
}

/**
 * Log user login event
 */
export async function logUserLogin(params: {
  organizationId: string
  userId: string
  userName: string
  userRole: string
  ipAddress?: string
  userAgent?: string
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "USER_LOGIN",
    resourceType: "USER",
    resourceId: params.userId,
    severity: "INFO",
    details: { loginTime: new Date().toISOString() },
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  })
}

/**
 * Log user logout event
 */
export async function logUserLogout(params: {
  organizationId: string
  userId: string
  userName: string
  userRole: string
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "USER_LOGOUT",
    resourceType: "USER",
    resourceId: params.userId,
    severity: "INFO",
  })
}

/**
 * Get audit logs with filtering
 * Fixed to use correct column names
 */
export async function getAuditLogs(params: {
  organizationId: string
  action?: string
  severity?: AuditSeverity
  userId?: string
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
}) {
  const limit = params.limit || 50
  const offset = params.offset || 0
  const startDate = params.startDate || new Date("1970-01-01")
  const endDate = params.endDate || new Date()

  let logs
  let total

  if (params.action && params.severity) {
    logs = await sql`
      SELECT * FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "action" = ${params.action}
        AND "severity" = ${params.severity}
        AND "createdAt" >= ${startDate}
        AND "createdAt" <= ${endDate}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "action" = ${params.action}
        AND "severity" = ${params.severity}
    `
    total = Number.parseInt(countResult[0]?.count || "0")
  } else if (params.action) {
    logs = await sql`
      SELECT * FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "action" = ${params.action}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "action" = ${params.action}
    `
    total = Number.parseInt(countResult[0]?.count || "0")
  } else if (params.severity) {
    logs = await sql`
      SELECT * FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "severity" = ${params.severity}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "severity" = ${params.severity}
    `
    total = Number.parseInt(countResult[0]?.count || "0")
  } else if (params.userId) {
    logs = await sql`
      SELECT * FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "userId" = ${params.userId}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
        AND "userId" = ${params.userId}
    `
    total = Number.parseInt(countResult[0]?.count || "0")
  } else {
    logs = await sql`
      SELECT * FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
      ORDER BY "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}
    `
    const countResult = await sql`
      SELECT COUNT(*) as count FROM "MessagingAuditLog"
      WHERE "organizationId" = ${params.organizationId}
    `
    total = Number.parseInt(countResult[0]?.count || "0")
  }

  return { logs, total }
}

/**
 * Get violation statistics
 */
export async function getViolationStats(params: {
  organizationId: string
  startDate?: Date
  endDate?: Date
}) {
  const violations = await sql`
    SELECT "violationType", COUNT(*) as count
    FROM "MessagingContactViolation"
    WHERE "organizationId" = ${params.organizationId}
      AND ("createdAt" >= ${params.startDate || new Date("1970-01-01")} 
           AND "createdAt" <= ${params.endDate || new Date()})
    GROUP BY "violationType"
  `

  const total = violations.reduce((sum, v) => sum + Number.parseInt(v.count), 0)
  const byType = Object.fromEntries(violations.map((v) => [v.violationType, Number.parseInt(v.count)]))

  return { total, byType }
}

/**
 * Log campaign created event
 */
export async function logCampaignCreated(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  campaignId: string
  campaignName: string
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "CAMPAIGN_CREATED",
    resourceType: "CAMPAIGN",
    resourceId: params.campaignId,
    severity: "INFO",
    details: { campaignName: params.campaignName },
  })
}

/**
 * Log campaign sent event
 */
export async function logCampaignSent(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  campaignId: string
  campaignName: string
  recipientCount: number
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "CAMPAIGN_SENT",
    resourceType: "CAMPAIGN",
    resourceId: params.campaignId,
    severity: "INFO",
    details: {
      campaignName: params.campaignName,
      recipientCount: params.recipientCount,
    },
  })
}

/**
 * Log campaign deleted event
 */
export async function logCampaignDeleted(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  campaignId: string
  campaignName: string
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "CAMPAIGN_DELETED",
    resourceType: "CAMPAIGN",
    resourceId: params.campaignId,
    severity: "WARNING",
    details: { campaignName: params.campaignName },
  })
}

/**
 * Log data sync event
 */
export async function logDataSync(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  dataSourceId: string
  dataSourceName: string
  recordCount: number
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "DATA_SYNC",
    resourceType: "DATA_SOURCE",
    resourceId: params.dataSourceId,
    severity: "INFO",
    details: {
      dataSourceName: params.dataSourceName,
      recordCount: params.recordCount,
    },
  })
}

/**
 * Log settings updated event
 */
export async function logSettingsUpdated(params: {
  organizationId: string
  userId: string
  userName: string
  userRole?: string
  settingType: string
  changes: Record<string, unknown>
}): Promise<void> {
  await logAuditEvent({
    organizationId: params.organizationId,
    userId: params.userId,
    userName: params.userName,
    userRole: params.userRole,
    action: "SETTINGS_UPDATED",
    resourceType: "SETTINGS",
    resourceId: params.settingType,
    severity: "INFO",
    details: params.changes,
  })
}
