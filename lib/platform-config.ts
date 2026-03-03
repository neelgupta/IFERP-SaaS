/**
 * Platform Configuration - Auto-detection for Vercel/AWS/Generic Hosting
 *
 * This module provides functions to automatically detect the platform domain
 * and CNAME target based on environment variables and request context.
 *
 * For Vercel hosting (default):
 * - CNAME target defaults to cname.vercel-dns.com (Vercel's standard CNAME)
 * - Platform domain is auto-detected from request host
 *
 * For custom hosting, set these environment variables:
 * - NEXT_PUBLIC_PLATFORM_DOMAIN: Your platform's primary domain (e.g., iferp.ai)
 * - PLATFORM_CNAME_TARGET: Stable DNS entry point for client CNAME records
 * - PLATFORM_SERVER_IP: (DEPRECATED) Only for legacy root domain A records
 */

import { headers } from "next/headers"

// ==================== TYPES ====================

export type HostingProvider = "vercel" | "aws-alb" | "aws-cloudfront" | "generic" | "development"

export type DnsRecordType = "A" | "CNAME" | "ALIAS" | "ANAME"

export interface PlatformConfig {
  domain: string
  cnameTarget: string
  serverIp: string | null // Deprecated - only for legacy root domain support
  hostingProvider: HostingProvider
  preferredRecordType: DnsRecordType
  isDevelopment: boolean
  supportsRootDomains: boolean
}

// ==================== CONSTANTS ====================

// Vercel's standard CNAME target for custom domains
const VERCEL_CNAME_TARGET = "cname.vercel-dns.com"

// Default fallback domain (should be overridden by env var or request host)
const DEFAULT_PLATFORM_DOMAIN = "iferp.ai"

// ==================== SERVER-SIDE FUNCTIONS ====================

/**
 * Get platform configuration (server-side only)
 * This reads from environment variables and request headers
 */
export async function getPlatformConfig(): Promise<PlatformConfig> {
  const isDevelopment = process.env.NODE_ENV === "development"

  // Try to get domain from various sources
  let domain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN

  // Fallback to request host header if not set
  if (!domain) {
    try {
      const headersList = await headers()
      const host = headersList.get("host") || headersList.get("x-forwarded-host")
      if (host && !host.includes("localhost")) {
        // Extract base domain (remove port if present)
        domain = host.split(":")[0]
      }
    } catch {
      // Headers not available (e.g., during static generation)
    }
  }

  // Final fallback
  if (!domain) {
    domain = isDevelopment ? "localhost:3000" : DEFAULT_PLATFORM_DOMAIN
  }

  const cnameTarget = process.env.PLATFORM_CNAME_TARGET || VERCEL_CNAME_TARGET

  const serverIp = process.env.PLATFORM_SERVER_IP || null

  // Detect hosting provider from CNAME target
  const hostingProvider = detectHostingProvider(cnameTarget, isDevelopment)

  const preferredRecordType: DnsRecordType = "CNAME"

  const supportsRootDomains = Boolean(cnameTarget || serverIp)

  return {
    domain,
    cnameTarget,
    serverIp,
    hostingProvider,
    preferredRecordType,
    isDevelopment,
    supportsRootDomains,
  }
}

/**
 * Get platform domain only (can be used client-side via env var)
 */
export function getPlatformDomain(): string {
  return process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || DEFAULT_PLATFORM_DOMAIN
}

/**
 * Get platform CNAME target - stable entry point for client DNS
 * This is the primary target all client domains should point to
 * Defaults to Vercel's standard CNAME target
 */
export function getPlatformCnameTarget(): string {
  return process.env.PLATFORM_CNAME_TARGET || VERCEL_CNAME_TARGET
}

/**
 * Get platform server IP (DEPRECATED - only for legacy root domain support)
 */
export function getPlatformServerIp(): string | null {
  return process.env.PLATFORM_SERVER_IP || null
}

/**
 * @deprecated Use getPlatformCnameTarget() instead
 */
export function getPlatformLoadBalancerCname(): string | null {
  return getPlatformCnameTarget()
}

// ==================== DETECTION HELPERS ====================

/**
 * Detect hosting provider from CNAME target
 * Added Vercel detection
 */
function detectHostingProvider(cnameTarget: string, isDevelopment: boolean): HostingProvider {
  if (isDevelopment) {
    return "development"
  }

  // Vercel hosting detection
  if (cnameTarget.includes("vercel-dns.com") || cnameTarget.includes("vercel.app")) {
    return "vercel"
  }

  if (cnameTarget.includes(".elb.amazonaws.com")) {
    return "aws-alb"
  }

  if (cnameTarget.includes(".cloudfront.net")) {
    return "aws-cloudfront"
  }

  return "generic"
}

// ==================== VALIDATION ====================

/**
 * Check if platform is properly configured for custom domains
 */
export function isPlatformConfigured(): boolean {
  const domain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN
  const cnameTarget = process.env.PLATFORM_CNAME_TARGET

  // Must have domain and CNAME target configured
  return Boolean(domain && cnameTarget)
}

/**
 * Get configuration warnings for admin display
 * Updated warnings to reflect Vercel defaults
 */
export function getConfigurationWarnings(): string[] {
  const warnings: string[] = []

  if (!process.env.NEXT_PUBLIC_PLATFORM_DOMAIN) {
    warnings.push("NEXT_PUBLIC_PLATFORM_DOMAIN is not set. Using request host or default domain.")
  }

  if (!process.env.PLATFORM_CNAME_TARGET) {
    // No warning needed - Vercel default is appropriate
  }

  if (process.env.PLATFORM_SERVER_IP) {
    warnings.push(
      "PLATFORM_SERVER_IP is deprecated. Use PLATFORM_CNAME_TARGET for better flexibility. IP will only be shown for legacy root domain support.",
    )
  }

  return warnings
}

// ==================== DNS TARGET HELPERS ====================

/**
 * Get the appropriate DNS target for all CNAME records
 * This is the stable entry point that clients configure
 */
export function getCnameTarget(): string {
  return getPlatformCnameTarget()
}

/**
 * Get the appropriate DNS target for root domain records
 * Recommends ALIAS/ANAME to CNAME target, with A record as fallback
 */
export function getRootDomainTarget(): {
  type: DnsRecordType
  value: string
  fallback?: { type: DnsRecordType; value: string }
} | null {
  const cnameTarget = getPlatformCnameTarget()
  const serverIp = process.env.PLATFORM_SERVER_IP

  // Primary recommendation: ALIAS to CNAME target
  const result: { type: DnsRecordType; value: string; fallback?: { type: DnsRecordType; value: string } } = {
    type: "ALIAS",
    value: cnameTarget,
  }

  // Fallback: A record if server IP is configured
  if (serverIp) {
    result.fallback = {
      type: "A",
      value: serverIp,
    }
  }

  return result
}
