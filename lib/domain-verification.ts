/**
 * Domain Verification Utilities
 *
 * Handles DNS verification for custom domains using CNAME-based architecture.
 */

let cryptoModule: typeof import("crypto") | null = null
if (typeof window === "undefined") {
  try {
    cryptoModule = require("crypto")
  } catch {
    // crypto not available in preview environment
  }
}

// Platform configuration - Use Vercel's standard CNAME target as default
export const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "iferp.ai"
export const CNAME_TARGET = process.env.PLATFORM_CNAME_TARGET || "cname.vercel-dns.com"

/**
 * Generates a unique verification token for a domain
 */
export function generateVerificationToken(domain: string, organizationId: string): string {
  if (!cryptoModule) {
    // Fallback for preview environment - generate a pseudo-random token
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 18)
    return `verify-preview-${timestamp}-${random}`
  }

  const data = `${domain}:${organizationId}:${Date.now()}:${cryptoModule.randomBytes(16).toString("hex")}`
  const hash = cryptoModule.createHash("sha256").update(data).digest("hex")
  return `verify-${hash}`
}

/**
 * Parses a domain into its components
 */
export function parseDomain(domain: string): {
  isApexDomain: boolean
  subdomain: string | null
  baseDomain: string
} {
  const parts = domain.split(".")

  // Handle common TLDs
  const commonTLDs = ["com", "org", "net", "edu", "gov", "io", "co", "ai"]
  const commonSLDs = ["co.uk", "com.au", "ac.uk", "org.uk", "com.br", "ac.in", "edu.in"]

  // Check for two-part SLDs (e.g., co.uk)
  const lastTwo = parts.slice(-2).join(".")
  const isTwoPartSLD = commonSLDs.includes(lastTwo)

  let baseDomain: string
  let subdomain: string | null

  if (isTwoPartSLD) {
    // e.g., conferences.university.ac.uk
    baseDomain = parts.slice(-3).join(".")
    subdomain = parts.length > 3 ? parts.slice(0, -3).join(".") : null
  } else {
    // e.g., conferences.university.edu
    baseDomain = parts.slice(-2).join(".")
    subdomain = parts.length > 2 ? parts.slice(0, -2).join(".") : null
  }

  return {
    isApexDomain: subdomain === null,
    subdomain,
    baseDomain,
  }
}

/**
 * Generates DNS configuration for a custom domain
 */
export function generateDNSConfiguration(
  domain: string,
  verificationToken: string,
  options: {
    cnameTarget?: string
    serverIp?: string
    ttl?: number
  } = {},
) {
  const { isApexDomain, subdomain } = parseDomain(domain)
  const cnameTarget = options.cnameTarget || CNAME_TARGET
  const ttl = options.ttl || 3600

  const records: Array<{
    type: string
    name: string
    value: string
    ttl: number
    required: boolean
    description: string
    priority?: number
  }> = []

  // Primary record (CNAME for subdomains, ALIAS/A for apex)
  if (isApexDomain) {
    // Root domain - recommend ALIAS, fallback to A
    records.push({
      type: "ALIAS",
      name: "@",
      value: cnameTarget,
      ttl,
      required: true,
      description:
        "Points your root domain to the platform. Use ALIAS if your DNS provider supports it (Cloudflare, Route53, DNSimple).",
      priority: 1,
    })

    // Add A record as alternative
    if (options.serverIp) {
      records.push({
        type: "A",
        name: "@",
        value: options.serverIp,
        ttl,
        required: false,
        description:
          "Alternative: Use A record if your provider doesn't support ALIAS. Note: Requires update if server IP changes.",
        priority: 2,
      })
    }

    // Recommend www subdomain
    records.push({
      type: "CNAME",
      name: "www",
      value: cnameTarget,
      ttl,
      required: false,
      description: "Recommended: Add www subdomain for better compatibility.",
      priority: 3,
    })
  } else {
    // Subdomain - use CNAME
    records.push({
      type: "CNAME",
      name: subdomain || "@",
      value: cnameTarget,
      ttl,
      required: true,
      description: `Points your subdomain to the platform via ${cnameTarget}`,
      priority: 1,
    })
  }

  // TXT verification record
  const txtName = isApexDomain ? "_verification" : `_verification.${subdomain}`
  records.push({
    type: "TXT",
    name: txtName,
    value: verificationToken,
    ttl,
    required: true,
    description: "Verifies domain ownership. Add this record exactly as shown.",
    priority: 0,
  })

  return {
    domain,
    isApexDomain,
    subdomain,
    cnameTarget,
    records: records.sort((a, b) => (a.priority || 0) - (b.priority || 0)),
  }
}

/**
 * Verifies DNS records for a domain
 * Note: In production, use a DNS library like 'dns' or 'dns2'
 */
export async function verifyDNSRecords(
  domain: string,
  expectedToken: string,
): Promise<{
  verified: boolean
  cnameValid: boolean
  txtValid: boolean
  errors: string[]
}> {
  const errors: string[] = []
  let cnameValid = false
  let txtValid = false

  // In demo mode, simulate verification
  if (process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL) {
    return {
      verified: true,
      cnameValid: true,
      txtValid: true,
      errors: [],
    }
  }

  try {
    // Dynamic import for server-side only
    const dns = await import("dns/promises")
    const { isApexDomain, subdomain } = parseDomain(domain)

    // Check CNAME record (skip for apex domains)
    if (!isApexDomain) {
      try {
        const cnameRecords = await dns.resolveCname(domain)
        cnameValid = cnameRecords.some(
          (record) => record.replace(/\.$/, "").toLowerCase() === CNAME_TARGET.toLowerCase(),
        )
        if (!cnameValid) {
          errors.push(`CNAME record found but points to wrong target: ${cnameRecords[0]}`)
        }
      } catch (err: any) {
        if (err.code === "ENODATA" || err.code === "ENOTFOUND") {
          errors.push("CNAME record not found")
        } else {
          errors.push(`CNAME lookup failed: ${err.message}`)
        }
      }
    } else {
      // For apex domains, we can't check CNAME, assume valid if TXT is valid
      cnameValid = true
    }

    // Check TXT verification record
    const txtDomain = isApexDomain
      ? `_verification.${domain}`
      : `_verification.${subdomain}.${domain.split(".").slice(-2).join(".")}`

    try {
      const txtRecords = await dns.resolveTxt(txtDomain)
      const flatRecords = txtRecords.flat()
      txtValid = flatRecords.some((record) => record === expectedToken)
      if (!txtValid && flatRecords.length > 0) {
        errors.push(`TXT record found but value doesn't match`)
      }
    } catch (err: any) {
      if (err.code === "ENODATA" || err.code === "ENOTFOUND") {
        errors.push("TXT verification record not found")
      } else {
        errors.push(`TXT lookup failed: ${err.message}`)
      }
    }
  } catch (err: any) {
    errors.push(`DNS verification error: ${err.message}`)
  }

  return {
    verified: cnameValid && txtValid,
    cnameValid,
    txtValid,
    errors,
  }
}

/**
 * Domain status types
 */
export type DomainStatus = "PENDING" | "VERIFYING" | "ACTIVE" | "FAILED" | "SUSPENDED"
export type SslStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED" | "EXPIRED"

/**
 * DNS record type for display
 */
export interface DNSRecord {
  type: string
  name: string
  value: string
  ttl: number
  required: boolean
  description: string
  priority?: number
}
