export const PLATFORM_PERMISSIONS = {
  // Organization Management
  "organizations.view": "View organizations",
  "organizations.create": "Create organizations",
  "organizations.edit": "Edit organizations",
  "organizations.delete": "Delete organizations",
  "organizations.suspend": "Suspend organizations",

  // Subscription Management
  "subscriptions.view": "View subscriptions",
  "subscriptions.create": "Create/modify plans",
  "subscriptions.process": "Process payments",
  "subscriptions.refund": "Issue refunds",
  "subscriptions.invoices": "Generate invoices",

  // Module Management
  "modules.view": "View modules",
  "modules.enable": "Enable/disable modules",
  "modules.configure": "Configure module features",
  "modules.pricing": "Set module pricing",

  // Platform Settings
  "settings.payment": "Payment gateway configuration",
  "settings.currency": "Currency settings",
  "settings.tax": "Tax configuration",
  "settings.system": "System settings",

  // Analytics & Reports
  "analytics.view": "View platform analytics",
  "analytics.export": "Export reports",
  "analytics.financial": "View financial reports",

  // RBAC Management
  "rbac.view": "View roles and permissions",
  "rbac.manage": "Manage roles and permissions",

  // Support Management (Restricted Access)
  "support.view.assigned": "View assigned support tickets only",
  "support.view.all": "View all support tickets",
  "support.respond": "Respond to support tickets",
  "support.manage": "Manage tickets, priorities, and assignments",

  // Knowledge Base (Public + Management)
  "kb.view": "View knowledge base articles",
  "kb.manage": "Create, edit, and publish articles",

  // Audit Logs (Restricted - Need to Know)
  "audit.view.own": "View own organization's audit logs",
  "audit.view.all": "View all audit logs (security team only)",
  "audit.manage": "Manage retention policies and access logs",

  // Alerts & Monitoring
  "alerts.view": "View platform alerts",
  "alerts.manage": "Configure alert rules and thresholds",

  // Diagnostics (Aggregated Data Only)
  "diagnostics.view": "View aggregated organization health metrics",
  "diagnostics.advanced": "Access detailed diagnostics (requires justification)",

  // Privacy & Data Protection
  "privacy.consents": "Manage user privacy consents",
  "privacy.exports": "Process data export requests (GDPR)",
  "privacy.deletions": "Process data deletion requests (GDPR)",
  "privacy.access_logs": "View data access audit trail",
} as const

export type PlatformPermission = keyof typeof PLATFORM_PERMISSIONS

export interface PlatformRole {
  id: string
  name: string
  description: string
  permissions: PlatformPermission[]
  isSystem: boolean
  createdAt: Date
}

export const PLATFORM_ROLES: PlatformRole[] = [
  {
    id: "role-superadmin",
    name: "Super Admin",
    description: "Full platform access - can do everything",
    permissions: Object.keys(PLATFORM_PERMISSIONS) as PlatformPermission[],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-billing",
    name: "Billing Manager",
    description: "Manage subscriptions, invoices, and payments only",
    permissions: [
      "organizations.view",
      "subscriptions.view",
      "subscriptions.process",
      "subscriptions.refund",
      "subscriptions.invoices",
      "analytics.financial",
      "alerts.view",
    ],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-support",
    name: "Support Manager",
    description: "Handle customer support with privacy-compliant data access",
    permissions: [
      "support.view.assigned", // NOT support.view.all
      "support.respond",
      "kb.view",
      "kb.manage",
      "organizations.view",
      "diagnostics.view",
      "alerts.view",
    ],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-analytics",
    name: "Analytics Viewer",
    description: "Read-only access to platform analytics",
    permissions: ["analytics.view", "analytics.export", "diagnostics.view"],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-modules",
    name: "Module Manager",
    description: "Manage available modules and features, no org/billing access",
    permissions: ["modules.view", "modules.enable", "modules.configure", "modules.pricing"],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-privacy-officer",
    name: "Privacy Officer",
    description: "Handle GDPR requests and privacy compliance",
    permissions: [
      "organizations.view",
      "audit.view.all",
      "privacy.consents",
      "privacy.exports",
      "privacy.deletions",
      "privacy.access_logs",
    ],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
  {
    id: "role-security",
    name: "Security Administrator",
    description: "Monitor security and access logs",
    permissions: [
      "organizations.view",
      "audit.view.all",
      "audit.manage",
      "privacy.access_logs",
      "alerts.view",
      "alerts.manage",
    ],
    isSystem: true,
    createdAt: new Date("2025-01-01"),
  },
]

export interface PlatformAdminUser {
  id: string
  email: string
  name: string
  roleId: string
  isActive: boolean
  lastLoginAt: Date | null
  createdAt: Date
}

export const PLATFORM_ADMIN_USERS: PlatformAdminUser[] = [
  {
    id: "admin-1",
    email: "superadmin@platform.com",
    name: "Platform Super Admin",
    roleId: "role-superadmin",
    isActive: true,
    lastLoginAt: new Date("2025-01-10"),
    createdAt: new Date("2025-01-01"),
  },
]

export function hasPermission(userRole: PlatformRole | undefined, permission: PlatformPermission): boolean {
  if (!userRole) return false
  return userRole.permissions.includes(permission)
}

export function getRoleById(roleId: string): PlatformRole | undefined {
  return PLATFORM_ROLES.find((role) => role.id === roleId)
}

export function canAccessResource(
  userRoleId: string,
  resourceType: "ticket" | "audit_log" | "diagnostic" | "alert",
  resourceOrgId?: string,
): boolean {
  const role = getRoleById(userRoleId)
  if (!role) return false

  // Super Admin can access everything
  if (role.id === "role-superadmin") return true

  // Privacy Officer can access audit logs and privacy data
  if (role.id === "role-privacy-officer" && resourceType === "audit_log") return true

  // Security Admin can access audit logs and alerts
  if (role.id === "role-security" && (resourceType === "audit_log" || resourceType === "alert")) return true

  // Support Manager can only access assigned tickets
  if (role.id === "role-support" && resourceType === "ticket") {
    // Check if ticket is assigned to this user
    // In production, query database for assignment
    return hasPermission(role, "support.view.assigned")
  }

  // Default deny for privacy protection
  return false
}
