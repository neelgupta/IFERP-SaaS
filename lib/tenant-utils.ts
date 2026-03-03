import prisma from "./db"
import { getSession } from "./auth"

/**
 * Get tenant ID from session
 * Used to get current user's organization ID
 */
export async function getTenantId(): Promise<string | null> {
  const session = await getSession()
  return session?.organizationId || null
}

/**
 * Get tenant by domain (subdomain or custom domain)
 * Used by middleware to resolve tenant from incoming request
 */
export async function getTenantByDomain(hostname: string) {
  if (!hostname) {
    return null
  }

  // Remove port if present (localhost:3000 -> localhost)
  const cleanHostname = hostname.split(":")[0]

  // Try to find by custom domain first
  let tenant = await prisma.organization.findUnique({
    where: { primaryDomain: cleanHostname },
    select: {
      id: true,
      slug: true,
      brandName: true,
      status: true,
      domainVerified: true,
      subdomain: true,
      primaryDomain: true,
    },
  })

  // If not found, try to find by subdomain
  if (!tenant) {
    const isSubdomain = cleanHostname.endsWith(".platform.com")
    const subdomain = isSubdomain ? cleanHostname.split(".")[0] : cleanHostname

    tenant = await prisma.organization.findUnique({
      where: { subdomain },
      select: {
        id: true,
        slug: true,
        brandName: true,
        status: true,
        domainVerified: true,
        subdomain: true,
        primaryDomain: true,
      },
    })
  }

  return tenant
}

/**
 * Check if subdomain is available
 */
export async function isSubdomainAvailable(subdomain: string): Promise<boolean> {
  const existing = await prisma.organization.findUnique({
    where: { subdomain },
    select: { id: true },
  })

  return !existing
}

/**
 * Check if slug is available
 */
export async function isSlugAvailable(slug: string): Promise<boolean> {
  const existing = await prisma.organization.findUnique({
    where: { slug },
    select: { id: true },
  })

  return !existing
}

/**
 * Validate subdomain format
 */
export function isValidSubdomain(subdomain: string): boolean {
  // Must be lowercase alphanumeric with hyphens, 3-63 characters
  const subdomainRegex = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$/

  if (!subdomainRegex.test(subdomain)) {
    return false
  }

  // Reserved subdomains
  const reserved = [
    "www",
    "api",
    "app",
    "admin",
    "dashboard",
    "mail",
    "email",
    "ftp",
    "blog",
    "help",
    "support",
    "docs",
    "status",
    "cdn",
    "static",
    "assets",
    "files",
    "upload",
    "download",
    "test",
    "staging",
    "dev",
    "demo",
    "sandbox",
  ]

  return !reserved.includes(subdomain)
}

/**
 * Validate custom domain format
 */
export function isValidDomain(domain: string): boolean {
  // Basic domain validation
  const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i
  return domainRegex.test(domain)
}

/**
 * Generate slug from organization name
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with hyphen
    .replace(/^-+|-+$/g, "") // Remove leading/trailing hyphens
    .slice(0, 63) // Max length
}

/**
 * Generate unique verification token for domain verification
 */
export function generateVerificationToken(): string {
  return `verify-${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`
}
