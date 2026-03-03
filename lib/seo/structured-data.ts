import type { Conference, Organization } from "@prisma/client"

/**
 * Generate Schema.org Event structured data for conferences
 * Helps Google show rich snippets with event dates, location, etc.
 */
export function generateEventStructuredData(
  conference: Conference,
  organization: Pick<Organization, "name" | "brandName">,
  baseUrl: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: conference.name,
    description: conference.description || undefined,
    startDate: conference.startDate.toISOString(),
    endDate: conference.endDate.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
    location: {
      "@type": "Place",
      name: conference.location,
      address: {
        "@type": "PostalAddress",
        addressLocality: conference.location,
      },
    },
    image: conference.bannerUrl || conference.logoUrl || undefined,
    url: `${baseUrl}/conferences/${conference.slug}`,
    organizer: {
      "@type": "Organization",
      name: organization.brandName || organization.name,
      url: baseUrl,
    },
    offers: conference.submissionStartDate
      ? {
          "@type": "Offer",
          url: `${baseUrl}/conferences/${conference.slug}/submit`,
          availability: "https://schema.org/InStock",
          validFrom: conference.submissionStartDate.toISOString(),
        }
      : undefined,
  }
}

/**
 * Generate Organization structured data for homepage
 */
export function generateOrganizationStructuredData(
  organization: Pick<Organization, "name" | "brandName" | "logoUrl" | "metaDescription" | "supportEmail">,
  baseUrl: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: organization.brandName || organization.name,
    url: baseUrl,
    logo: organization.logoUrl || undefined,
    description: organization.metaDescription || undefined,
    contactPoint: {
      "@type": "ContactPoint",
      email: organization.supportEmail,
      contactType: "customer support",
    },
  }
}

/**
 * Generate BreadcrumbList structured data for navigation
 */
export function generateBreadcrumbStructuredData(items: Array<{ name: string; url: string }>, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${baseUrl}${item.url}`,
    })),
  }
}
