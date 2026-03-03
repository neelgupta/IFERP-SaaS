import { sql } from "@/lib/db"
import dns from "dns/promises"
import crypto from "crypto"
import { parseDomain, getDnsRecordHostVariations } from "./domain-utils"

/**
 * Domain Management Library
 *
 * Handles custom domain setup, verification, and DNS management
 * Integrates with Vercel Domains API for automatic SSL provisioning
 */

export interface DNSRecord {
  type: string
  host: string
  hostVariations: {
    full: string
    short: string
    fqdn: string
    display: string
  }
  value: string
  ttl: number
}

export interface DomainSetupResult {
  domain: string
  verificationToken: string
  dnsRecords: DNSRecord[]
  status: "pending" | "verified"
  isApexDomain: boolean
  subdomain: string | null
  baseDomain: string
}

/**
 * Validate domain format
 */
export function isValidDomain(domain: string): boolean {
  // Remove protocol if present
  domain = domain.replace(/^https?:\/\//, "")

  // Domain regex (basic validation)
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i

  return domainRegex.test(domain)
}

/**
 * Generate verification token
 */
function generateVerificationToken(): string {
  return `verify-${crypto.randomBytes(16).toString("hex")}`
}

/**
 * Add custom domain to organization
 */
export async function addCustomDomain(organizationId: string, customDomain: string): Promise<DomainSetupResult> {
  // Validate domain format
  if (!isValidDomain(customDomain)) {
    throw new Error("Invalid domain format")
  }

  // Check if domain is already in use
  const existingOrgs = await sql`
    SELECT id FROM "Organization" 
    WHERE ("primaryDomain" = ${customDomain} OR subdomain = ${customDomain})
    AND id != ${organizationId}
    LIMIT 1
  `

  if (existingOrgs.length > 0) {
    throw new Error("Domain is already in use by another organization")
  }

  // Generate verification token
  const verificationToken = generateVerificationToken()

  // Update organization with custom domain
  await sql`
    UPDATE "Organization" 
    SET "primaryDomain" = ${customDomain},
        "domainVerificationToken" = ${verificationToken},
        "domainVerified" = false,
        "updatedAt" = NOW()
    WHERE id = ${organizationId}
  `

  const domainParts = parseDomain(customDomain)

  // Get platform domain from environment
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "platform.com"

  const cnameHostVariations = getDnsRecordHostVariations(customDomain)
  const txtHostVariations = getDnsRecordHostVariations(customDomain, "_verification")

  // Return DNS instructions
  return {
    domain: customDomain,
    verificationToken,
    dnsRecords: [
      {
        type: "CNAME",
        host: customDomain,
        hostVariations: cnameHostVariations,
        value: platformDomain,
        ttl: 3600,
      },
      {
        type: "TXT",
        host: `_verification.${customDomain}`,
        hostVariations: txtHostVariations,
        value: verificationToken,
        ttl: 3600,
      },
    ],
    status: "pending",
    isApexDomain: domainParts.isApexDomain,
    subdomain: domainParts.subdomain,
    baseDomain: domainParts.baseDomain,
  }
}

/**
 * Verify domain ownership via DNS TXT record
 */
export async function verifyDomain(organizationId: string): Promise<boolean> {
  const orgs = await sql`
    SELECT "primaryDomain", "domainVerificationToken" 
    FROM "Organization" 
    WHERE id = ${organizationId}
  `

  if (orgs.length === 0 || !orgs[0].primaryDomain || !orgs[0].domainVerificationToken) {
    throw new Error("No domain configured for verification")
  }

  const org = orgs[0]

  try {
    // Check TXT record
    const txtRecords = await dns.resolveTxt(`_verification.${org.primaryDomain}`)
    const verified = txtRecords.flat().includes(org.domainVerificationToken)

    if (verified) {
      // Update organization
      await sql`
        UPDATE "Organization" 
        SET "domainVerified" = true, "updatedAt" = NOW()
        WHERE id = ${organizationId}
      `

      // Add domain to Vercel (if in production)
      if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
        await addDomainToVercel(org.primaryDomain)
      }
    }

    return verified
  } catch (error) {
    console.error("DNS verification failed:", error)
    return false
  }
}

/**
 * Add domain to Vercel project via API
 */
export async function addDomainToVercel(domain: string): Promise<void> {
  const vercelToken = process.env.VERCEL_TOKEN
  const vercelProjectId = process.env.VERCEL_PROJECT_ID

  if (!vercelToken || !vercelProjectId) {
    console.warn("Vercel credentials not configured, skipping domain addition")
    return
  }

  try {
    const response = await fetch(`https://api.vercel.com/v10/projects/${vercelProjectId}/domains`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${vercelToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: domain }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error("Failed to add domain to Vercel:", error)
      throw new Error(`Vercel API error: ${error.message || response.statusText}`)
    }

    console.log(`Domain ${domain} added to Vercel project`)
  } catch (error) {
    console.error("Error adding domain to Vercel:", error)
    throw error
  }
}

/**
 * Remove custom domain from organization
 */
export async function removeCustomDomain(organizationId: string): Promise<void> {
  const orgs = await sql`
    SELECT "primaryDomain" FROM "Organization" WHERE id = ${organizationId}
  `

  if (orgs.length === 0 || !orgs[0].primaryDomain) {
    return // No domain to remove
  }

  const primaryDomain = orgs[0].primaryDomain

  // Remove from Vercel if configured
  if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
    try {
      await removeDomainFromVercel(primaryDomain)
    } catch (error) {
      console.error("Failed to remove domain from Vercel:", error)
      // Continue with local removal even if Vercel fails
    }
  }

  // Update organization
  await sql`
    UPDATE "Organization" 
    SET "primaryDomain" = NULL,
        "domainVerified" = false,
        "domainVerificationToken" = NULL,
        "updatedAt" = NOW()
    WHERE id = ${organizationId}
  `
}

/**
 * Remove domain from Vercel project
 */
async function removeDomainFromVercel(domain: string): Promise<void> {
  const vercelToken = process.env.VERCEL_TOKEN
  const vercelProjectId = process.env.VERCEL_PROJECT_ID

  if (!vercelToken || !vercelProjectId) {
    return
  }

  const response = await fetch(`https://api.vercel.com/v9/projects/${vercelProjectId}/domains/${domain}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${vercelToken}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Failed to remove domain from Vercel: ${error.message}`)
  }

  console.log(`Domain ${domain} removed from Vercel project`)
}

/**
 * Check domain availability
 */
export async function checkDomainAvailability(domain: string): Promise<boolean> {
  const existingOrgs = await sql`
    SELECT id FROM "Organization" 
    WHERE "primaryDomain" = ${domain} OR subdomain = ${domain}
    LIMIT 1
  `

  return existingOrgs.length === 0
}

/**
 * Get domain status for organization
 */
export async function getDomainStatus(organizationId: string) {
  const orgs = await sql`
    SELECT subdomain, "primaryDomain", "domainVerified", "domainVerificationToken"
    FROM "Organization" 
    WHERE id = ${organizationId}
  `

  if (orgs.length === 0) {
    throw new Error("Organization not found")
  }

  const org = orgs[0]

  return {
    customDomain: org.primaryDomain,
    verified: org.domainVerified,
    verificationToken: org.domainVerificationToken,
  }
}

/**
 * Detailed DNS verification with specific error messages
 */
export interface VerificationResult {
  success: boolean
  errors: Array<{
    record: "CNAME" | "TXT"
    message: string
    details: string
  }>
  warnings: string[]
}

/**
 * Verify domain ownership via DNS TXT record with detailed error reporting
 */
export async function verifyDomainDetailed(organizationId: string): Promise<VerificationResult> {
  const orgs = await sql`
    SELECT "primaryDomain", "domainVerificationToken" 
    FROM "Organization" 
    WHERE id = ${organizationId}
  `

  if (orgs.length === 0 || !orgs[0].primaryDomain || !orgs[0].domainVerificationToken) {
    return {
      success: false,
      errors: [
        {
          record: "TXT",
          message: "No domain configured",
          details: "Please add a custom domain before attempting verification",
        },
      ],
      warnings: [],
    }
  }

  const org = orgs[0]
  const errors: VerificationResult["errors"] = []
  const warnings: string[] = []
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "platform.com"

  try {
    // Check CNAME record
    try {
      const cnameRecords = await dns.resolveCname(org.primaryDomain)
      if (cnameRecords.length === 0 || !cnameRecords.some((r) => r.includes(platformDomain))) {
        errors.push({
          record: "CNAME",
          message: "CNAME record not found or incorrect",
          details: `Expected CNAME to point to ${platformDomain}, but ${cnameRecords.length > 0 ? `found ${cnameRecords[0]}` : "no CNAME found"}`,
        })
      }
    } catch (error: any) {
      if (error.code === "ENODATA" || error.code === "ENOTFOUND") {
        errors.push({
          record: "CNAME",
          message: "CNAME record not found",
          details: "The CNAME record has not been added or DNS has not propagated yet. This can take 5-60 minutes.",
        })
      } else {
        errors.push({
          record: "CNAME",
          message: "DNS lookup failed",
          details: error.message,
        })
      }
    }

    // Check TXT record
    try {
      const txtRecords = await dns.resolveTxt(`_verification.${org.primaryDomain}`)
      const flatRecords = txtRecords.flat()

      if (!flatRecords.includes(org.domainVerificationToken)) {
        errors.push({
          record: "TXT",
          message: "TXT record not found or incorrect",
          details: `Expected verification token, but found: ${flatRecords.join(", ") || "no TXT records"}`,
        })
      }
    } catch (error: any) {
      if (error.code === "ENODATA" || error.code === "ENOTFOUND") {
        errors.push({
          record: "TXT",
          message: "TXT verification record not found",
          details: "The TXT record has not been added or DNS has not propagated yet. This can take 5-60 minutes.",
        })
      } else {
        errors.push({
          record: "TXT",
          message: "DNS lookup failed",
          details: error.message,
        })
      }
    }

    // If no errors, mark as verified
    if (errors.length === 0) {
      await sql`
        UPDATE "Organization" 
        SET "domainVerified" = true, "updatedAt" = NOW()
        WHERE id = ${organizationId}
      `

      // Add domain to Vercel (if in production)
      if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
        await addDomainToVercel(org.primaryDomain)
      }

      return {
        success: true,
        errors: [],
        warnings,
      }
    }

    return {
      success: false,
      errors,
      warnings,
    }
  } catch (error: any) {
    return {
      success: false,
      errors: [
        {
          record: "TXT",
          message: "Verification error",
          details: error.message,
        },
      ],
      warnings: [],
    }
  }
}
