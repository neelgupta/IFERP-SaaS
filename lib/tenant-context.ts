import { cache } from "react"
import { sql, DEMO_MODE } from "./db"

/**
 * Tenant configuration returned from context
 */
export interface TenantConfig {
  id: string
  slug: string
  name: string
  brandName: string
  subdomain: string
  primaryDomain: string | null
  logoUrl: string | null
  faviconUrl: string | null
  primaryColor: string
  secondaryColor: string
  accentColor: string | null
  supportEmail: string
  contactEmail: string
  phone: string | null
  plan: string
  status: string
  enabledFeatures: string[]
  maxConferences: number
  maxUsers: number
  maxSubmissions: number
  timezone: string
  locale: string
  currency: string
}

/**
 * Resolve organization by subdomain - used by API routes and server components
 * Simplified to use direct SQL now that RLS is disabled on Organization table
 * Also checks primaryDomain for full domain matches (e.g., cms.iferp.in)
 */
export async function resolveOrganizationBySubdomain(
  subdomain: string,
  fullHost?: string,
): Promise<{
  found: boolean
  organizationId?: string
  organizationSlug?: string
  organizationName?: string
} | null> {
  if (DEMO_MODE) {
    return { found: false }
  }

  try {
    if (fullHost) {
      const domainOrgs = await sql`
        SELECT id, slug, name
        FROM "Organization"
        WHERE "primaryDomain" = ${fullHost}
        LIMIT 1
      `

      if (domainOrgs.length > 0) {
        const org = domainOrgs[0]
        return {
          found: true,
          organizationId: org.id,
          organizationSlug: org.slug,
          organizationName: org.name,
        }
      }
    }

    const orgs = await sql`
      SELECT id, slug, name
      FROM "Organization"
      WHERE subdomain = ${subdomain}
      LIMIT 1
    `

    if (orgs.length > 0) {
      const org = orgs[0]
      return {
        found: true,
        organizationId: org.id,
        organizationSlug: org.slug,
        organizationName: org.name,
      }
    }

    return { found: false }
  } catch (error) {
    console.error("[tenant-context] Error resolving subdomain:", error)
    return null
  }
}

/**
 * Get organization by ID - direct database lookup
 * Simplified to use direct SQL now that RLS is disabled on Organization table
 */
export async function getOrganizationById(orgId: string): Promise<TenantConfig | null> {
  if (DEMO_MODE) {
    return getDemoTenantConfig()
  }

  try {
    const tenants = await sql`
      SELECT 
        id,
        slug,
        name,
        "brandName",
        subdomain,
        "primaryDomain",
        "logoUrl",
        "primaryColor",
        "secondaryColor",
        "supportEmail",
        "subscriptionPlan",
        status,
        features,
        "maxConferences",
        "maxUsers",
        timezone,
        locale,
        "defaultCurrency"
      FROM "Organization"
      WHERE id = ${orgId}
      LIMIT 1
    `

    if (tenants.length === 0) {
      return null
    }

    const tenant = tenants[0]
    return {
      id: tenant.id,
      slug: tenant.slug || "",
      name: tenant.name || "",
      brandName: tenant.brandName || tenant.name || "CMS",
      subdomain: tenant.subdomain || "",
      primaryDomain: tenant.primaryDomain || null,
      logoUrl: tenant.logoUrl || null,
      faviconUrl: null,
      primaryColor: tenant.primaryColor || "#3B82F6",
      secondaryColor: tenant.secondaryColor || "#10B981",
      accentColor: null,
      supportEmail: tenant.supportEmail || "support@example.com",
      contactEmail: tenant.supportEmail || "contact@example.com",
      phone: null,
      plan: tenant.subscriptionPlan || "BASIC",
      status: tenant.status || "ACTIVE",
      enabledFeatures: tenant.features || [],
      maxConferences: tenant.maxConferences || 10,
      maxUsers: tenant.maxUsers || 100,
      maxSubmissions: 1000,
      timezone: tenant.timezone || "UTC",
      locale: tenant.locale || "en",
      currency: tenant.defaultCurrency || "USD",
    }
  } catch (error) {
    console.error("[tenant-context] Error getting organization by ID:", error)
    return null
  }
}

function getDemoTenantConfig(): TenantConfig {
  return {
    id: "default-org-id",
    slug: "default",
    name: "CMS Platform",
    brandName: "CMS",
    subdomain: "app",
    primaryDomain: null,
    logoUrl: null,
    faviconUrl: null,
    primaryColor: "#3B82F6",
    secondaryColor: "#10B981",
    accentColor: "#F59E0B",
    supportEmail: "support@example.com",
    contactEmail: "contact@example.com",
    phone: null,
    plan: "PRO",
    status: "ACTIVE",
    enabledFeatures: ["plagiarism_check", "auto_review", "analytics", "custom_branding"],
    maxConferences: 100,
    maxUsers: 1000,
    maxSubmissions: 10000,
    timezone: "UTC",
    locale: "en",
    currency: "USD",
  }
}

/**
 * Get current tenant context from request headers
 * Falls back to subdomain resolution if x-tenant-id is not set
 */
export const getTenantContext = cache(async (): Promise<TenantConfig> => {
  const headers = await import("next/headers")
  const headersList = await headers.headers()
  const tenantId = headersList.get("x-tenant-id")
  const host = headersList.get("host") || ""

  if (DEMO_MODE) {
    return getDemoTenantConfig()
  }

  if (tenantId && tenantId !== "default-org-id") {
    const tenant = await getOrganizationById(tenantId)
    if (tenant) {
      return tenant
    }
  }

  const hostParts = host.split(".")
  if (hostParts.length >= 2) {
    const subdomain = hostParts[0]

    if (subdomain && subdomain !== "www" && subdomain !== "localhost" && subdomain !== "api") {
      const resolved = await resolveOrganizationBySubdomain(subdomain, host)
      if (resolved?.found && resolved.organizationId) {
        const tenant = await getOrganizationById(resolved.organizationId)
        if (tenant) {
          return tenant
        }
      }
    }
  }

  // If we have a tenantId but couldn't resolve, throw specific error
  if (tenantId && tenantId !== "default-org-id") {
    throw new Error(`Organization not found for ID: ${tenantId}`)
  }

  throw new Error("Failed to resolve organization")
})

/**
 * Check if tenant has specific feature enabled
 */
export async function hasFeature(feature: string): Promise<boolean> {
  const tenant = await getTenantContext()
  return tenant.enabledFeatures.includes(feature)
}

/**
 * Check if tenant has access based on subscription plan
 */
export async function hasPlanAccess(requiredPlan: "BASIC" | "PRO" | "ENTERPRISE"): Promise<boolean> {
  const tenant = await getTenantContext()

  const planHierarchy = {
    BASIC: 1,
    PRO: 2,
    ENTERPRISE: 3,
  }

  return planHierarchy[tenant.plan as keyof typeof planHierarchy] >= planHierarchy[requiredPlan]
}

/**
 * Get tenant ID only (lightweight version)
 */
export const getTenantId = cache(async (): Promise<string> => {
  const headers = await import("next/headers")
  const headersList = await headers.headers()
  const tenantId = headersList.get("x-tenant-id")

  if (!tenantId) {
    throw new Error("Tenant context not found")
  }

  return tenantId
})
