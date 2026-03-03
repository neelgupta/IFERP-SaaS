import { headers } from "next/headers"
import { getTenantByDomain } from "@/lib/tenant-utils"
import prisma from "@/lib/db"
import type { Metadata } from "next"

interface SEOConfig {
  title?: string
  description?: string
  keywords?: string[]
  ogImage?: string
  noIndex?: boolean
}

/**
 * Generate tenant-aware metadata for pages
 * Uses custom domain for canonical URLs
 */
export async function generateTenantMetadata(pagePath: string, config?: SEOConfig): Promise<Metadata> {
  const headersList = headers()
  const host = headersList.get("host") || ""

  // Get tenant from custom domain or subdomain
  const tenant = await getTenantByDomain(host)

  if (!tenant) {
    return generateDefaultMetadata(pagePath, config)
  }

  // Fetch full org details for SEO fields
  const org = await prisma.organization.findUnique({
    where: { id: tenant.id },
    select: {
      brandName: true,
      metaTitle: true,
      metaDescription: true,
      ogImageUrl: true,
      twitterHandle: true,
      googleSiteVerification: true,
      primaryDomain: true,
      subdomain: true,
    },
  })

  if (!org) {
    return generateDefaultMetadata(pagePath, config)
  }

  // Use custom domain if available, fallback to subdomain
  const baseUrl = org.primaryDomain ? `https://${org.primaryDomain}` : `https://${tenant.slug}.platform.com`

  const title = config?.title || org.metaTitle || org.brandName
  const description = config?.description || org.metaDescription || `Conference management platform by ${org.brandName}`

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: `%s | ${org.brandName}`,
    },
    description: description,
    keywords: config?.keywords || [],
    openGraph: {
      title: title,
      description: description,
      url: `${baseUrl}${pagePath}`,
      siteName: org.brandName,
      images: org.ogImageUrl
        ? [
            {
              url: org.ogImageUrl,
              width: 1200,
              height: 630,
              alt: org.brandName,
            },
          ]
        : [],
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: org.twitterHandle,
      creator: org.twitterHandle,
      images: org.ogImageUrl ? [org.ogImageUrl] : [],
    },
    alternates: {
      canonical: `${baseUrl}${pagePath}`,
    },
    robots: {
      index: !config?.noIndex,
      follow: !config?.noIndex,
      googleBot: {
        index: !config?.noIndex,
        follow: !config?.noIndex,
      },
    },
    verification: org.googleSiteVerification
      ? {
          google: org.googleSiteVerification,
        }
      : undefined,
  }
}

/**
 * Generate metadata for conference detail pages
 */
export async function generateConferenceMetadata(conferenceSlug: string): Promise<Metadata> {
  const headersList = headers()
  const host = headersList.get("host") || ""
  const tenant = await getTenantByDomain(host)

  if (!tenant) {
    return generateDefaultMetadata("/conferences")
  }

  const conference = await prisma.conference.findFirst({
    where: {
      slug: conferenceSlug,
      organizationId: tenant.id,
      isDeleted: false,
    },
    include: {
      organization: {
        select: {
          brandName: true,
          primaryDomain: true,
          subdomain: true,
        },
      },
    },
  })

  if (!conference) {
    return generateDefaultMetadata("/conferences")
  }

  const baseUrl = conference.organization.primaryDomain
    ? `https://${conference.organization.primaryDomain}`
    : `https://${tenant.slug}.platform.com`

  const title = conference.metaTitle || conference.name
  const description =
    conference.metaDescription ||
    conference.description ||
    `Join ${conference.name} from ${conference.startDate.toLocaleDateString()} to ${conference.endDate.toLocaleDateString()} at ${conference.location}`

  return {
    metadataBase: new URL(baseUrl),
    title: title,
    description: description,
    keywords: conference.keywords || [],
    openGraph: {
      title: title,
      description: description,
      url: `${baseUrl}/conferences/${conference.slug}`,
      siteName: conference.organization.brandName,
      images:
        conference.ogImageUrl || conference.bannerUrl
          ? [
              {
                url: conference.ogImageUrl || conference.bannerUrl || "",
                width: 1200,
                height: 630,
                alt: conference.name,
              },
            ]
          : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: title,
      description: description,
      images: conference.ogImageUrl || conference.bannerUrl ? [conference.ogImageUrl || conference.bannerUrl] : [],
    },
    alternates: {
      canonical: `${baseUrl}/conferences/${conference.slug}`,
    },
    robots: {
      index: !conference.noIndex && conference.isPublic,
      follow: !conference.noIndex && conference.isPublic,
    },
  }
}

/**
 * Fallback metadata when tenant not found
 */
function generateDefaultMetadata(pagePath: string, config?: SEOConfig): Metadata {
  return {
    title: config?.title || "Conference Management System",
    description:
      config?.description ||
      "Complete conference management platform for paper submission, peer review, payments, and certificate generation.",
    robots: {
      index: false,
      follow: false,
    },
  }
}
