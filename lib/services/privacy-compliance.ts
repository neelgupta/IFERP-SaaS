// Privacy Compliance Service
// Handles data redaction, masking, anonymization, and user rights

export interface PrivacyConsent {
  consentType: "BEHAVIORAL_TRACKING" | "PERFORMANCE_MONITORING" | "CHURN_PREDICTION" | "MARKETING_ANALYTICS"
  granted: boolean
  grantedAt: Date
  revokedAt?: Date
}

export interface DataAccessRequest {
  adminUserId: string
  adminEmail: string
  resourceType: string
  resourceId: string
  organizationId: string
  justification: string
  accessLevel: "READ" | "WRITE" | "DELETE"
}

// Sensitive data redaction patterns
const REDACTION_PATTERNS = [
  {
    name: "Credit Card",
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: "[CARD-REDACTED]",
  },
  {
    name: "SSN",
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    replacement: "[SSN-REDACTED]",
  },
  {
    name: "Email in Text",
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    replacement: "[EMAIL-REDACTED]",
  },
  {
    name: "Phone",
    pattern: /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
    replacement: "[PHONE-REDACTED]",
  },
  {
    name: "Password",
    pattern: /\b(password|passwd|pwd)[\s:=]+\S+/gi,
    replacement: "password: [REDACTED]",
  },
]

/**
 * Redact sensitive information from text
 * GDPR Article 5 - Data Minimization
 */
export function redactSensitiveData(text: string): string {
  let redacted = text

  for (const pattern of REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern.pattern, pattern.replacement)
  }

  return redacted
}

/**
 * Mask email address for display
 * Shows first letter + *** + domain
 */
export function maskEmail(email: string): string {
  if (!email || !email.includes("@")) return email

  const [local, domain] = email.split("@")
  const maskedLocal = local[0] + "***" + (local.length > 1 ? local[local.length - 1] : "")
  return `${maskedLocal}@${domain}`
}

/**
 * Mask phone number
 * Shows only last 4 digits
 */
export function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return "****"
  return "***-***-" + phone.slice(-4)
}

/**
 * Mask personal data in object for support staff view
 * GDPR Principle of Data Minimization
 */
export function maskPersonalData<T extends Record<string, any>>(data: T, sensitiveFields: string[]): T {
  const masked = { ...data }

  for (const field of sensitiveFields) {
    if (masked[field]) {
      if (field.toLowerCase().includes("email")) {
        masked[field] = maskEmail(masked[field])
      } else if (field.toLowerCase().includes("phone")) {
        masked[field] = maskPhone(masked[field])
      } else {
        // Generic masking
        masked[field] = "***MASKED***"
      }
    }
  }

  return masked
}

/**
 * Check if user has given consent for specific data processing
 * GDPR Article 6 - Legal Basis & Article 7 - Consent
 */
export async function hasUserConsent(userId: string, consentType: PrivacyConsent["consentType"]): Promise<boolean> {
  // In production, query database
  // For now, default to no consent (privacy-first approach)
  console.log("[v0] Checking consent for user:", userId, "type:", consentType)
  return false
}

/**
 * Log access to sensitive personal data
 * GDPR Article 30 - Records of Processing Activities
 */
export async function logDataAccess(request: DataAccessRequest): Promise<void> {
  console.log("[v0] Data access logged:", {
    admin: request.adminEmail,
    resource: `${request.resourceType}:${request.resourceId}`,
    org: request.organizationId,
    justification: request.justification,
    level: request.accessLevel,
    timestamp: new Date().toISOString(),
  })

  // In production, insert into data_access_logs table
  // This creates an audit trail of who accessed personal data
}

/**
 * Calculate data retention deadline based on policy
 */
export function getRetentionDeadline(
  dataType: "AUDIT_LOGS" | "SUPPORT_TICKETS" | "ERROR_LOGS" | "PERFORMANCE_METRICS",
  createdAt: Date,
): Date {
  const retentionDays: Record<typeof dataType, number> = {
    AUDIT_LOGS: 365, // 12 months
    SUPPORT_TICKETS: 730, // 24 months
    ERROR_LOGS: 90, // 3 months
    PERFORMANCE_METRICS: 365, // 12 months (with consent)
  }

  const deadline = new Date(createdAt)
  deadline.setDate(deadline.getDate() + retentionDays[dataType])
  return deadline
}

/**
 * Check if data should be deleted based on retention policy
 */
export function shouldDeleteData(retentionDeadline: Date): boolean {
  return new Date() > retentionDeadline
}

/**
 * Anonymize IP address for privacy
 * GDPR considers IP addresses personal data
 */
export function anonymizeIPAddress(ip: string): string {
  // Hash the IP address
  // In production, use proper crypto hash
  const hash = btoa(ip + "salt_secure_123")
  return hash.substring(0, 16)
}

/**
 * Sanitize error logs to remove personal data
 * Errors may accidentally contain user input
 */
export function sanitizeErrorLog(
  errorMessage: string,
  stackTrace: string,
): {
  message: string
  stack: string
} {
  return {
    message: redactSensitiveData(errorMessage),
    stack: redactSensitiveData(stackTrace),
  }
}

/**
 * Determine if user can access specific data
 * Implements principle of least privilege
 */
export function canAccessData(userRole: string, dataType: string, dataOwnerOrgId: string, userOrgId?: string): boolean {
  // Super Admin can access all data
  if (userRole === "superadmin") {
    return true
  }

  // Support Manager can only access assigned tickets
  if (userRole === "support" && dataType === "ticket") {
    // Check if ticket is assigned to this user
    // Implementation depends on your auth system
    return true
  }

  // Organization users can only access their own data
  if (userOrgId) {
    return dataOwnerOrgId === userOrgId
  }

  // Default deny
  return false
}

/**
 * Generate GDPR-compliant data export for user
 * Article 20 - Right to Data Portability
 */
export interface UserDataExport {
  auditLogs: any[]
  supportTickets: any[]
  healthMetrics: any[]
  consents: any[]
  generatedAt: Date
}

export async function exportUserData(organizationId: string): Promise<UserDataExport> {
  // In production, query all relevant tables
  console.log("[v0] Exporting data for organization:", organizationId)

  return {
    auditLogs: [],
    supportTickets: [],
    healthMetrics: [],
    consents: [],
    generatedAt: new Date(),
  }
}

/**
 * Request deletion of user data
 * GDPR Article 17 - Right to Erasure
 */
export async function requestDataDeletion(
  organizationId: string,
  requestedBy: string,
  reason: string,
): Promise<{ requestId: string; status: string }> {
  console.log("[v0] Data deletion requested:", {
    org: organizationId,
    by: requestedBy,
    reason: reason,
  })

  // In production:
  // 1. Create deletion request record
  // 2. Notify admins for approval
  // 3. Execute deletion after approval
  // 4. Some data may need to be retained for legal reasons

  return {
    requestId: "del_" + Math.random().toString(36).substring(7),
    status: "PENDING_APPROVAL",
  }
}
