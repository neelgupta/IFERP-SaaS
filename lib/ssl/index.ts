/**
 * SSL Provider Factory and Exports
 *
 * Central entry point for SSL provider functionality
 */

import type { SSLProvider, SSLProviderType, ProviderConfig } from "./types"
import { VercelProvider } from "./providers/vercel"
import { CloudflareProvider } from "./providers/cloudflare"
import { ManualProvider } from "./providers/manual"

// Re-export types
export * from "./types"

// Re-export providers
export { VercelProvider } from "./providers/vercel"
export { CloudflareProvider } from "./providers/cloudflare"
export { ManualProvider } from "./providers/manual"

/**
 * Get the configured SSL provider type from environment
 */
export function getConfiguredProviderType(): SSLProviderType {
  const provider = process.env.SSL_PROVIDER as SSLProviderType

  if (provider && ["vercel", "cloudflare", "manual"].includes(provider)) {
    return provider
  }

  // Auto-detect based on available credentials
  if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
    return "vercel"
  }

  if (process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ZONE_ID) {
    return "cloudflare"
  }

  // Default to manual if nothing else is configured
  return "manual"
}

/**
 * Create an SSL provider instance
 */
export function createSSLProvider(type?: SSLProviderType, config?: ProviderConfig): SSLProvider {
  const providerType = type || getConfiguredProviderType()

  switch (providerType) {
    case "vercel":
      return new VercelProvider(config)
    case "cloudflare":
      return new CloudflareProvider(config)
    case "manual":
      return new ManualProvider(config)
    default:
      throw new Error(`Unknown SSL provider type: ${providerType}`)
  }
}

/**
 * Get the default SSL provider based on environment configuration
 */
export function getSSLProvider(config?: ProviderConfig): SSLProvider {
  return createSSLProvider(undefined, config)
}

/**
 * Get all available SSL providers
 */
export function getAvailableProviders(): Array<{
  type: SSLProviderType
  name: string
  description: string
  configured: boolean
  configurationStatus: "configured" | "ready" | "setup_required"
}> {
  const vercelProvider = new VercelProvider()
  const cloudflareProvider = new CloudflareProvider()
  const manualProvider = new ManualProvider()

  return [
    {
      type: "vercel",
      name: "Vercel",
      description: "Automatic SSL via Vercel's edge network. Zero configuration required when hosted on Vercel.",
      configured: vercelProvider.isConfigured(),
      configurationStatus: vercelProvider.isConfigured() ? "configured" : "setup_required",
    },
    {
      type: "cloudflare",
      name: "Cloudflare",
      description: "Free SSL via Cloudflare's proxy. Works with any hosting provider. Includes DDoS protection.",
      configured: cloudflareProvider.isConfigured(),
      configurationStatus: cloudflareProvider.isConfigured() ? "configured" : "setup_required",
    },
    {
      type: "manual",
      name: "Manual / Certbot",
      description:
        "Self-managed SSL using Let's Encrypt Certbot or custom certificates. Full control over certificate management.",
      configured: manualProvider.isConfigured(),
      configurationStatus: "ready",
    },
  ]
}

/**
 * Check if any SSL provider is properly configured
 */
export function hasConfiguredProvider(): boolean {
  return getAvailableProviders().some((p) => p.configured && p.type !== "manual")
}

/**
 * Provider-specific environment variable requirements
 */
export const PROVIDER_ENV_VARS: Record<SSLProviderType, string[]> = {
  vercel: ["VERCEL_TOKEN", "VERCEL_PROJECT_ID"],
  cloudflare: ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID"],
  manual: ["CERTBOT_EMAIL", "PLATFORM_SERVER_IP"],
}

/**
 * Get missing environment variables for a provider
 */
export function getMissingEnvVars(type: SSLProviderType): string[] {
  const required = PROVIDER_ENV_VARS[type]
  return required.filter((key) => !process.env[key])
}
