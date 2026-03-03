/**
 * Domain parsing and DNS helper utilities
 *
 * Updated to use CNAME-based DNS configuration.
 * All client domains point to a stable CNAME target (e.g., cname.vercel-dns.com for Vercel)
 * instead of direct IP addresses for better flexibility.
 */

import {
  getPlatformDomain,
  getPlatformCnameTarget,
  getPlatformServerIp,
  getRootDomainTarget,
  type PlatformConfig,
} from "./platform-config"

export const PLATFORM_DOMAIN = getPlatformDomain()
export const PLATFORM_CNAME_TARGET = getPlatformCnameTarget()
/** @deprecated Use PLATFORM_CNAME_TARGET instead */
export const PLATFORM_IP = getPlatformServerIp()

export interface DomainParts {
  subdomain: string | null
  domain: string
  baseDomain: string
  isApexDomain: boolean
}

/**
 * Parse domain into its component parts
 */
export function parseDomain(fullDomain: string): DomainParts {
  // Remove protocol and trailing slashes
  fullDomain = fullDomain.replace(/^https?:\/\//, "").replace(/\/$/, "")

  const parts = fullDomain.split(".")

  // Detect apex domain (no subdomain)
  const isApexDomain = parts.length === 2

  if (isApexDomain) {
    return {
      subdomain: null,
      domain: fullDomain,
      baseDomain: fullDomain,
      isApexDomain: true,
    }
  }

  // Has subdomain
  const subdomain = parts[0]
  const baseDomain = parts.slice(1).join(".")

  return {
    subdomain,
    domain: fullDomain,
    baseDomain,
    isApexDomain: false,
  }
}

/**
 * Get DNS record host values for different providers
 */
export function getDnsRecordHostVariations(fullDomain: string, recordPrefix?: string) {
  const { subdomain, baseDomain, isApexDomain } = parseDomain(fullDomain)

  const prefix = recordPrefix ? `${recordPrefix}.` : ""

  return {
    // Full domain (some providers like Cloudflare)
    full: `${prefix}${fullDomain}`,
    // Subdomain only (GoDaddy, Namecheap)
    short: isApexDomain ? `${prefix}@` : `${prefix}${subdomain}`,
    // FQDN with trailing dot (AWS Route53)
    fqdn: `${prefix}${fullDomain}.`,
    // For display
    display: fullDomain,
  }
}

/**
 * Detect DNS provider from email or NS records (future enhancement)
 */
export function guessProviderFromDomain(email: string): string | null {
  const domain = email.split("@")[1]?.toLowerCase()

  const providerMap: Record<string, string> = {
    "godaddy.com": "godaddy",
    "namecheap.com": "namecheap",
    "cloudflare.com": "cloudflare",
    "google.com": "google-domains",
    "aws.com": "route53",
    "hover.com": "hover",
  }

  return providerMap[domain] || null
}

/**
 * Get provider-specific DNS instructions
 */
export function getProviderInstructions(provider: string) {
  const instructions: Record<
    string,
    {
      hostFormat: "full" | "short" | "fqdn"
      hostExample: string
      notes: string[]
    }
  > = {
    godaddy: {
      hostFormat: "short",
      hostExample: "conferences (just the subdomain)",
      notes: [
        "Log into GoDaddy DNS management",
        "In the 'Host' field, enter ONLY the subdomain part",
        "For root domain, use '@' symbol",
        "TTL is usually set to 1 Hour by default",
      ],
    },
    namecheap: {
      hostFormat: "short",
      hostExample: "conferences (just the subdomain)",
      notes: [
        "Go to Advanced DNS in Namecheap",
        "Click 'Add New Record'",
        "Enter ONLY the subdomain in the 'Host' field",
        "For root domain, use '@' symbol",
      ],
    },
    cloudflare: {
      hostFormat: "full",
      hostExample: "conferences.yourdomain.com (full domain)",
      notes: [
        "Open Cloudflare DNS settings",
        "Click 'Add record'",
        "Enter the FULL domain name",
        "Ensure 'Proxy status' is OFF (grey cloud) for CNAME records",
      ],
    },
    "google-domains": {
      hostFormat: "short",
      hostExample: "conferences (just the subdomain)",
      notes: [
        "Go to Google Domains DNS settings",
        "Select 'Custom records'",
        "Enter only the subdomain part",
        "Use '@' for root domain",
      ],
    },
    route53: {
      hostFormat: "fqdn",
      hostExample: "conferences.yourdomain.com. (with trailing dot)",
      notes: [
        "Open AWS Route 53 hosted zone",
        "Click 'Create record'",
        "Enter full domain WITH trailing dot",
        "Choose record type from dropdown",
      ],
    },
  }

  return instructions[provider] || null
}

/**
 * Generate mock verification token for preview mode
 */
export function generateMockVerificationToken(): string {
  // Generate a realistic-looking token without crypto dependencies
  const chars = "0123456789abcdef"
  let token = "verify-"
  for (let i = 0; i < 64; i++) {
    token += chars[Math.floor(Math.random() * chars.length)]
  }
  return token
}

/**
 * Generate DNS configuration for custom domain setup
 *
 * All domains now use CNAME records pointing to the platform's stable CNAME target.
 * This allows infrastructure changes without affecting client DNS.
 *
 * Environment variables:
 * - NEXT_PUBLIC_PLATFORM_DOMAIN: Platform domain (e.g., iferp.ai)
 * - PLATFORM_CNAME_TARGET: Stable CNAME entry point (defaults to cname.vercel-dns.com for Vercel)
 * - PLATFORM_SERVER_IP: (Deprecated) Only for legacy root domain A record fallback
 */
export function generateDNSConfiguration(domain: string, platformConfig?: Partial<PlatformConfig>) {
  const domainParts = parseDomain(domain)
  const verificationToken = generateMockVerificationToken()

  // Get platform configuration from env vars or provided config
  const platformDomain = platformConfig?.domain || getPlatformDomain()
  const cnameTarget = platformConfig?.cnameTarget || getPlatformCnameTarget()
  const serverIp = platformConfig?.serverIp || getPlatformServerIp()

  // Determine root domain target
  const rootTarget = getRootDomainTarget()

  const dnsRecords = domainParts.isApexDomain
    ? generateRootDomainRecords(domain, verificationToken, cnameTarget, serverIp, rootTarget)
    : generateSubdomainRecords(domain, verificationToken, cnameTarget)

  return {
    customDomain: domain,
    verified: false,
    verificationToken,
    sslStatus: null as "pending" | "active" | "failed" | null,
    dnsRecords,
    isApexDomain: domainParts.isApexDomain,
    subdomain: domainParts.subdomain,
    baseDomain: domainParts.baseDomain,
    previewMode: true,
    platformDomain,
    cnameTarget,
    platformConfig: {
      cnameTarget,
      serverIp,
      isConfigured: Boolean(cnameTarget),
    },
  }
}

/**
 * Generate DNS records for root/apex domains
 * Primary: ALIAS/ANAME to CNAME target
 * Fallback: A record (only if server IP configured)
 */
function generateRootDomainRecords(
  domain: string,
  verificationToken: string,
  cnameTarget: string,
  serverIp: string | null,
  rootTarget: { type: string; value: string; fallback?: { type: string; value: string } } | null,
) {
  const records: any[] = []

  records.push({
    type: "ALIAS",
    host: domain,
    hostVariations: getDnsRecordHostVariations(domain),
    value: cnameTarget,
    ttl: 3600,
    description: "Points your root domain to our platform (recommended)",
    isRequired: true,
    alternatives: ["ANAME", "CNAME flattening"],
    note: "Use ALIAS (Route53), ANAME (DNSimple), or CNAME flattening (Cloudflare) depending on your DNS provider. This allows us to change infrastructure without affecting your DNS configuration.",
    isPrimary: true,
  })

  if (serverIp) {
    records.push({
      type: "A",
      host: domain,
      hostVariations: getDnsRecordHostVariations(domain),
      value: serverIp,
      ttl: 3600,
      description: "Alternative: Direct IP (not recommended)",
      isRequired: false,
      note: "Only use this if your DNS provider does not support ALIAS/ANAME records. Note: You may need to update this if our server IP changes.",
      warning: true,
      isLegacy: true,
    })
  }

  // Optional: www subdomain CNAME
  records.push({
    type: "CNAME",
    host: `www.${domain}`,
    hostVariations: getDnsRecordHostVariations(`www.${domain}`),
    value: cnameTarget,
    ttl: 3600,
    description: "Points www subdomain to our platform",
    isRequired: false,
    note: "Recommended for www.yourdomain.com access",
  })

  // Verification TXT record
  records.push({
    type: "TXT",
    host: `_verification.${domain}`,
    hostVariations: getDnsRecordHostVariations(domain, "_verification"),
    value: verificationToken,
    ttl: 3600,
    description: "Verifies domain ownership",
    isRequired: true,
  })

  return records
}

/**
 * Generate DNS records for subdomains
 * Always use CNAME pointing to platform CNAME target
 */
function generateSubdomainRecords(domain: string, verificationToken: string, cnameTarget: string) {
  return [
    {
      type: "CNAME",
      host: domain,
      hostVariations: getDnsRecordHostVariations(domain),
      value: cnameTarget,
      ttl: 3600,
      description: "Points your subdomain to our platform",
      isRequired: true,
      note: "This CNAME points to our stable DNS entry point. Infrastructure changes on our end won't affect your DNS configuration.",
    },
    // Verification TXT record
    {
      type: "TXT",
      host: `_verification.${domain}`,
      hostVariations: getDnsRecordHostVariations(domain, "_verification"),
      value: verificationToken,
      ttl: 3600,
      description: "Verifies domain ownership",
      isRequired: true,
    },
  ]
}

/**
 * Validate domain format
 */
export function isValidDomain(domain: string): boolean {
  // Basic domain validation
  const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/
  return domainRegex.test(domain)
}

/**
 * Check if domain is a subdomain of the platform
 */
export function isPlatformSubdomain(domain: string): boolean {
  const platformDomain = getPlatformDomain()
  return domain.endsWith(`.${platformDomain}`)
}
