import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import { getTenantByDomain } from "@/lib/tenant-utils"
import prisma from "@/lib/db"

/**
 * Dynamic robots.txt per tenant
 * Blocks admin/dashboard areas from search engines
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  try {
    const headersList = headers()
    const host = headersList.get("host") || ""
    const tenant = await getTenantByDomain(host)

    if (!tenant) {
      return {
        rules: {
          userAgent: "*",
          disallow: "/",
        },
      }
    }

    const org = await prisma.organization.findUnique({
      where: { id: tenant.id },
      select: {
        primaryDomain: true,
        subdomain: true,
      },
    })

    if (!org) {
      return {
        rules: {
          userAgent: "*",
          disallow: "/",
        },
      }
    }

    const baseUrl = org.primaryDomain ? `https://${org.primaryDomain}` : `https://${org.subdomain}.platform.com`

    return {
      rules: [
        {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/api/",
            "/admin/",
            "/dashboard/",
            "/_next/",
            "/profile/",
            "/settings/",
            "/onboarding/",
            "/notifications/",
          ],
        },
      ],
      sitemap: `${baseUrl}/sitemap.xml`,
    }
  } catch (error) {
    console.error("[v0] Robots.txt generation error:", error)
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    }
  }
}
