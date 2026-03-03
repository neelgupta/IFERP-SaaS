import { headers } from "next/headers"

export interface AuthTenantData {
  brandName: string
  logoUrl: string | null
  faviconUrl: string | null
  primaryColor: string
  organizationId: string | null
}

const DEMO_MODE = process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL

const DEFAULT_BRANDING: AuthTenantData = {
  brandName: "CMS",
  logoUrl: null,
  faviconUrl: null,
  primaryColor: "#000000",
  organizationId: null,
}

/**
 * Get branding for auth pages based on the current domain
 * Works without authentication - reads domain from headers
 */
export async function getAuthTenantBranding(): Promise<AuthTenantData> {
  if (DEMO_MODE) {
    return DEFAULT_BRANDING
  }

  try {
    const { prisma } = await import("@/lib/prisma")

    const headersList = await headers()
    const host = headersList.get("host") || ""

    // Extract domain info
    const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "localhost:3000"
    const isCustomDomain = !host.includes(platformDomain) && !host.includes("localhost")

    let organization = null

    if (isCustomDomain) {
      // Look up by custom domain
      const customDomain = await prisma.customDomain.findUnique({
        where: { domain: host.split(":")[0] }, // Remove port if present
        select: {
          verified: true,
          status: true,
          organization: {
            select: {
              id: true,
              brandName: true,
              logoUrl: true,
              faviconUrl: true,
              primaryColor: true,
            },
          },
        },
      })

      if (customDomain?.verified && customDomain?.status === "ACTIVE") {
        organization = customDomain.organization
      }
    } else {
      // Check for subdomain
      const subdomain = host.split(".")[0]
      if (subdomain && subdomain !== "www" && subdomain !== "app") {
        organization = await prisma.organization.findUnique({
          where: { subdomain },
          select: {
            id: true,
            brandName: true,
            logoUrl: true,
            faviconUrl: true,
            primaryColor: true,
          },
        })
      }
    }

    if (organization) {
      return {
        brandName: organization.brandName || "CMS",
        logoUrl: organization.logoUrl,
        faviconUrl: organization.faviconUrl,
        primaryColor: organization.primaryColor || "#000000",
        organizationId: organization.id,
      }
    }

    return DEFAULT_BRANDING
  } catch (error) {
    console.error("[auth-context] Error fetching branding:", error)
    return DEFAULT_BRANDING
  }
}
