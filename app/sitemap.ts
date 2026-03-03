import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import { getTenantByDomain } from "@/lib/tenant-utils"
import prisma from "@/lib/db"

/**
 * Dynamic sitemap generation per tenant
 * Automatically includes all public conferences
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const headersList = headers()
    const host = headersList.get("host") || ""
    const tenant = await getTenantByDomain(host)

    if (!tenant) {
      return []
    }

    // Get organization details
    const org = await prisma.organization.findUnique({
      where: { id: tenant.id },
      select: {
        primaryDomain: true,
        subdomain: true,
      },
    })

    if (!org) {
      return []
    }

    const baseUrl = org.primaryDomain ? `https://${org.primaryDomain}` : `https://${org.subdomain}.platform.com`

    // Get all public conferences with slugs
    const conferences = await prisma.conference.findMany({
      where: {
        organizationId: tenant.id,
        isPublic: true,
        noIndex: false,
        isDeleted: false,
        slug: {
          not: null,
        },
      },
      select: {
        slug: true,
        updatedAt: true,
      },
    })

    const sitemap: MetadataRoute.Sitemap = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1,
      },
      ...conferences
        .filter((conf) => conf.slug)
        .map((conf) => ({
          url: `${baseUrl}/conferences/${conf.slug}`,
          lastModified: conf.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        })),
    ]

    // Update last sitemap generation time
    await prisma.organization
      .update({
        where: { id: tenant.id },
        data: {
          lastSitemapGeneration: new Date(),
          sitemapUrl: `${baseUrl}/sitemap.xml`,
        },
      })
      .catch(() => {
        // Ignore errors - don't block sitemap generation
      })

    return sitemap
  } catch (error) {
    console.error("[v0] Sitemap generation error:", error)
    return []
  }
}
