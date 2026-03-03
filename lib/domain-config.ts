/**
 * Domain Configuration Utilities
 *
 * Provides helper functions and constants for custom domain management
 */

import { CNAME_TARGET, PLATFORM_DOMAIN } from "./domain-verification"

// Environment variable validation
export function validateDomainEnvVars(): { valid: boolean; missing: string[] } {
  const required = ["NEXT_PUBLIC_PLATFORM_DOMAIN"]

  const optional = ["VERCEL_TOKEN", "VERCEL_PROJECT_ID", "PLATFORM_SERVER_IP"]

  const missing = required.filter((key) => !process.env[key])

  if (missing.length > 0) {
    console.warn(`[Domain Config] Missing required env vars: ${missing.join(", ")}`)
  }

  const missingOptional = optional.filter((key) => !process.env[key])
  if (missingOptional.length > 0) {
    console.info(
      `[Domain Config] Missing optional env vars (Vercel API features disabled): ${missingOptional.join(", ")}`,
    )
  }

  return {
    valid: missing.length === 0,
    missing,
  }
}

// Check if Vercel API integration is available
export function isVercelIntegrationEnabled(): boolean {
  return !!(process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID)
}

// Get platform configuration
export function getPlatformConfig() {
  return {
    platformDomain: PLATFORM_DOMAIN,
    cnameTarget: CNAME_TARGET,
    serverIp: process.env.PLATFORM_SERVER_IP,
    vercelEnabled: isVercelIntegrationEnabled(),
  }
}

// Vercel API helpers
export async function addDomainToVercel(domain: string): Promise<{ success: boolean; error?: string }> {
  if (!isVercelIntegrationEnabled()) {
    return { success: false, error: "Vercel integration not configured" }
  }

  try {
    const response = await fetch(`https://api.vercel.com/v10/projects/${process.env.VERCEL_PROJECT_ID}/domains`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: domain }),
    })

    if (!response.ok) {
      const error = await response.json()
      return { success: false, error: error.error?.message || "Failed to add domain to Vercel" }
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function removeDomainFromVercel(domain: string): Promise<{ success: boolean; error?: string }> {
  if (!isVercelIntegrationEnabled()) {
    return { success: false, error: "Vercel integration not configured" }
  }

  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/domains/${domain}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        },
      },
    )

    if (!response.ok && response.status !== 404) {
      const error = await response.json()
      return { success: false, error: error.error?.message || "Failed to remove domain from Vercel" }
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function getDomainConfigFromVercel(domain: string): Promise<{
  verified: boolean
  sslStatus: string
  error?: string
} | null> {
  if (!isVercelIntegrationEnabled()) {
    return null
  }

  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/domains/${domain}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        },
      },
    )

    if (!response.ok) {
      return null
    }

    const data = await response.json()

    return {
      verified: data.verified === true,
      sslStatus: data.verification?.[0]?.type === "TXT" ? "PENDING" : "ACTIVE",
    }
  } catch (error) {
    return null
  }
}
