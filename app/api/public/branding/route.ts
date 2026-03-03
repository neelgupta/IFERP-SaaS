import { type NextRequest, NextResponse } from "next/server"

// Default platform branding when no organization is found
const DEFAULT_BRANDING = {
  brandName: "CMS",
  logoUrl: null,
  faviconUrl: null,
  primaryColor: "#000000",
  secondaryColor: "#6B7280",
  organizationId: null,
}

// This check runs at module level to prevent any Prisma import attempt
const IS_PREVIEW_ENV =
  !process.env.DATABASE_URL || process.env.DEMO_MODE === "true" || process.env.VERCEL_ENV === "preview"

export async function GET(request: NextRequest) {
  if (IS_PREVIEW_ENV) {
    return NextResponse.json({
      success: true,
      branding: DEFAULT_BRANDING,
    })
  }

  // Additional runtime checks for v0 preview domains
  const host = request.headers.get("host") || ""
  const referer = request.headers.get("referer") || ""
  const isV0Preview =
    host.includes("vusercontent.net") ||
    host.includes("v0.dev") ||
    host.includes("v0.app") ||
    referer.includes("vusercontent.net") ||
    referer.includes("v0.dev")

  if (isV0Preview) {
    return NextResponse.json({
      success: true,
      branding: DEFAULT_BRANDING,
    })
  }

  const { searchParams } = new URL(request.url)
  let domain = searchParams.get("domain")
  const subdomain = searchParams.get("subdomain")

  // If no domain/subdomain provided, extract from host header
  if (!domain && !subdomain) {
    const hostHeader = request.headers.get("host") || request.headers.get("x-forwarded-host")
    if (hostHeader) {
      const hostWithoutPort = hostHeader.split(":")[0]
      if (
        !hostWithoutPort.includes("localhost") &&
        !hostWithoutPort.includes("vercel.app") &&
        !hostWithoutPort.includes("vusercontent.net")
      ) {
        domain = hostWithoutPort
      }
    }
  }

  try {
    // Only import Prisma after all preview/demo checks pass
    const { prisma } = await import("@/lib/prisma")

    let organization = null

    // First try to find by custom domain
    if (domain) {
      const customDomain = await prisma.customDomain.findUnique({
        where: { domain },
        select: {
          organizationId: true,
          verified: true,
          status: true,
          organization: {
            select: {
              id: true,
              brandName: true,
              logoUrl: true,
              faviconUrl: true,
              primaryColor: true,
              secondaryColor: true,
            },
          },
        },
      })

      if (customDomain?.verified && customDomain?.status === "ACTIVE") {
        organization = customDomain.organization
      }
    }

    // If no custom domain match, try subdomain
    if (!organization && subdomain) {
      organization = await prisma.organization.findUnique({
        where: { subdomain },
        select: {
          id: true,
          brandName: true,
          logoUrl: true,
          faviconUrl: true,
          primaryColor: true,
          secondaryColor: true,
        },
      })
    }

    // Return organization branding or default platform branding
    if (organization) {
      return NextResponse.json({
        success: true,
        branding: {
          brandName: organization.brandName || "CMS",
          logoUrl: organization.logoUrl,
          faviconUrl: organization.faviconUrl,
          primaryColor: organization.primaryColor || "#000000",
          secondaryColor: organization.secondaryColor || "#6B7280",
          organizationId: organization.id,
        },
      })
    }

    return NextResponse.json({
      success: true,
      branding: DEFAULT_BRANDING,
    })
  } catch (error) {
    console.error("[public/branding] Error fetching branding:", error)
    return NextResponse.json({
      success: true,
      branding: DEFAULT_BRANDING,
    })
  }
}
