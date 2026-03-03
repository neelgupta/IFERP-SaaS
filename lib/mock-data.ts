import type { SessionUser } from "./auth"

/**
 * Get a mock session for API routes in demo mode
 * Returns a session based on the current demo role cookie or defaults to SALES_TEAM
 */
export function getMockSession(): SessionUser {
  const demoOrgId = "default-org-id"
  const demoOrg = {
    id: demoOrgId,
    slug: "default",
    brandName: "CMS",
    logoUrl: null,
    primaryColor: "#3B82F6",
    secondaryColor: "#10B981",
    supportEmail: "support@example.com",
    subscribedModules: ["module-cms", "module-campus-partner"],
  }

  // Default to SALES_TEAM role for API routes since most demo API calls
  // are for admin/sales functionality
  return {
    id: "demo-sales-team-id",
    email: "sales@demo.example.com",
    firstName: "Demo",
    lastName: "User",
    role: "SALES_TEAM",
    isEmailVerified: true,
    isProfileComplete: true,
    organizationId: demoOrgId,
    organization: demoOrg,
    groups: [{ moduleId: "module-cms", moduleRole: null, campusPartnerId: null }],
  }
}

/**
 * Get a mock admin session for API routes in demo mode
 */
export function getMockAdminSession(): SessionUser {
  const demoOrgId = "default-org-id"
  const demoOrg = {
    id: demoOrgId,
    slug: "default",
    brandName: "CMS",
    logoUrl: null,
    primaryColor: "#3B82F6",
    secondaryColor: "#10B981",
    supportEmail: "support@example.com",
    subscribedModules: ["module-cms", "module-campus-partner"],
  }

  return {
    id: "demo-admin-id",
    email: "admin@example.com",
    firstName: "System",
    lastName: "Administrator",
    role: "ADMIN",
    isEmailVerified: true,
    isProfileComplete: true,
    organizationId: demoOrgId,
    organization: demoOrg,
    groups: [
      { moduleId: "module-cms", moduleRole: null, campusPartnerId: null },
      { moduleId: "module-campus-partner", moduleRole: null, campusPartnerId: null },
    ],
  }
}

/**
 * Default tenant for demo mode
 */
export const mockTenant = {
  id: "default-org-id",
  slug: "default",
  brandName: "CMS",
  logoUrl: null,
  primaryColor: "#3B82F6",
  secondaryColor: "#10B981",
  supportEmail: "support@example.com",
  subscribedModules: ["module-cms", "module-campus-partner"],
}
