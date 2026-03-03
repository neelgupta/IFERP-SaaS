// Registry of all monitorable API endpoints in the platform

export interface MonitoredEndpoint {
  id: string
  name: string
  path: string
  category:
    | "authentication"
    | "newsletter"
    | "messaging"
    | "submissions"
    | "conferences"
    | "payments"
    | "admin"
    | "campus-partner"
  critical: boolean
  description: string
}

export const AVAILABLE_ENDPOINTS: MonitoredEndpoint[] = [
  // Authentication - Critical
  {
    id: "auth-login",
    name: "Auth Login",
    path: "/api/auth/login",
    category: "authentication",
    critical: true,
    description: "User authentication endpoint",
  },
  {
    id: "auth-verify-otp",
    name: "OTP Verification",
    path: "/api/auth/verify-otp",
    category: "authentication",
    critical: true,
    description: "OTP verification for 2FA",
  },
  {
    id: "auth-logout",
    name: "Auth Logout",
    path: "/api/auth/logout",
    category: "authentication",
    critical: false,
    description: "User logout endpoint",
  },
  {
    id: "auth-me",
    name: "Current User",
    path: "/api/auth/me",
    category: "authentication",
    critical: false,
    description: "Get current user session",
  },

  // Newsletter
  {
    id: "newsletter-send",
    name: "Newsletter Send",
    path: "/api/admin/newsletter/send",
    category: "newsletter",
    critical: true,
    description: "Send newsletter campaigns",
  },
  {
    id: "newsletter-campaigns",
    name: "Campaigns API",
    path: "/api/admin/newsletter/campaigns",
    category: "newsletter",
    critical: false,
    description: "Manage newsletter campaigns",
  },
  {
    id: "newsletter-groups",
    name: "Contact Groups",
    path: "/api/admin/newsletter/groups",
    category: "newsletter",
    critical: false,
    description: "Manage contact groups",
  },
  {
    id: "newsletter-settings",
    name: "Newsletter Settings",
    path: "/api/admin/newsletter/settings",
    category: "newsletter",
    critical: false,
    description: "Newsletter configuration",
  },

  // Messaging
  {
    id: "messaging-threads",
    name: "Message Threads",
    path: "/api/messaging/threads",
    category: "messaging",
    critical: true,
    description: "Email threads and conversations",
  },
  {
    id: "messaging-search",
    name: "Message Search",
    path: "/api/messaging/search",
    category: "messaging",
    critical: false,
    description: "Search messages",
  },
  {
    id: "messaging-analytics",
    name: "Messaging Analytics",
    path: "/api/messaging/analytics",
    category: "messaging",
    critical: false,
    description: "Messaging statistics",
  },

  // Submissions
  {
    id: "submissions-list",
    name: "Submissions List",
    path: "/api/admin/submissions",
    category: "submissions",
    critical: true,
    description: "List all submissions",
  },
  {
    id: "submissions-export",
    name: "Submissions Export",
    path: "/api/admin/submissions/export",
    category: "submissions",
    critical: false,
    description: "Export submissions data",
  },
  {
    id: "submissions-bulk",
    name: "Bulk Operations",
    path: "/api/admin/submissions/bulk",
    category: "submissions",
    critical: false,
    description: "Bulk submission operations",
  },

  // Conferences
  {
    id: "conferences-list",
    name: "Conferences API",
    path: "/api/admin/conferences",
    category: "conferences",
    critical: true,
    description: "Manage conferences",
  },
  {
    id: "conferences-sessions",
    name: "Sessions API",
    path: "/api/admin/sessions",
    category: "conferences",
    critical: false,
    description: "Manage conference sessions",
  },
  {
    id: "conferences-certificates",
    name: "Certificates API",
    path: "/api/admin/certificates/generate",
    category: "conferences",
    critical: false,
    description: "Generate certificates",
  },

  // Payments
  {
    id: "payments-create-session",
    name: "Payment Sessions",
    path: "/api/payments/create-session",
    category: "payments",
    critical: true,
    description: "Create payment sessions",
  },
  {
    id: "payments-gateways",
    name: "Payment Gateways",
    path: "/api/admin/payment-gateways",
    category: "payments",
    critical: false,
    description: "Manage payment gateways",
  },

  // Admin
  {
    id: "admin-dashboard",
    name: "Admin Dashboard",
    path: "/api/admin/dashboard",
    category: "admin",
    critical: true,
    description: "Admin dashboard data",
  },
  {
    id: "admin-analytics",
    name: "Analytics API",
    path: "/api/admin/analytics",
    category: "admin",
    critical: false,
    description: "Platform analytics",
  },
  {
    id: "admin-permissions",
    name: "Permissions API",
    path: "/api/admin/permissions",
    category: "admin",
    critical: false,
    description: "RBAC permissions",
  },

  // Campus Partner
  {
    id: "campus-partner-stats",
    name: "Partner Stats",
    path: "/api/campus-partner/stats",
    category: "campus-partner",
    critical: false,
    description: "Campus partner statistics",
  },
  {
    id: "campus-partner-benefits",
    name: "Benefits API",
    path: "/api/campus-partner/benefits",
    category: "campus-partner",
    critical: false,
    description: "Partner benefits",
  },
]

export const ENDPOINT_CATEGORIES = [
  { id: "authentication", name: "Authentication", icon: "shield" },
  { id: "newsletter", name: "Newsletter", icon: "mail" },
  { id: "messaging", name: "Messaging", icon: "message-square" },
  { id: "submissions", name: "Submissions", icon: "file-text" },
  { id: "conferences", name: "Conferences", icon: "calendar" },
  { id: "payments", name: "Payments", icon: "credit-card" },
  { id: "admin", name: "Administration", icon: "settings" },
  { id: "campus-partner", name: "Campus Partner", icon: "graduation-cap" },
] as const

export function getEndpointsByCategory(category: string): MonitoredEndpoint[] {
  return AVAILABLE_ENDPOINTS.filter((e) => e.category === category)
}

export function getCriticalEndpoints(): MonitoredEndpoint[] {
  return AVAILABLE_ENDPOINTS.filter((e) => e.critical)
}

export function getEndpointById(id: string): MonitoredEndpoint | undefined {
  return AVAILABLE_ENDPOINTS.find((e) => e.id === id)
}
