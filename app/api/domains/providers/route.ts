/**
 * SSL Providers API
 *
 * GET /api/domains/providers - List available SSL providers and their status
 */

import { type NextRequest, NextResponse } from "next/server"
import { getAvailableProviders, getConfiguredProviderType, getMissingEnvVars } from "@/lib/ssl"

export async function GET(request: NextRequest) {
  try {
    const providers = getAvailableProviders()
    const currentProvider = getConfiguredProviderType()

    // Add missing env vars info for each provider
    const providersWithEnvInfo = providers.map((provider) => ({
      ...provider,
      missingEnvVars: getMissingEnvVars(provider.type),
      isCurrent: provider.type === currentProvider,
    }))

    return NextResponse.json({
      providers: providersWithEnvInfo,
      currentProvider,
      // Provider-specific instructions
      instructions: {
        vercel: {
          title: "Vercel (Automatic SSL)",
          description:
            "SSL certificates are automatically provisioned when your domain is verified. No additional configuration required.",
          steps: [
            "Add your domain using the form above",
            "Configure the DNS records shown",
            "Wait for DNS propagation (5-60 minutes)",
            "Click Verify - SSL will be provisioned automatically",
          ],
          envVars: ["VERCEL_TOKEN", "VERCEL_PROJECT_ID"],
        },
        cloudflare: {
          title: "Cloudflare (Universal SSL)",
          description:
            "Free SSL through Cloudflare's proxy. Requires your domain to be added to Cloudflare and proxy mode enabled.",
          steps: [
            "Add your domain to Cloudflare (if not already)",
            "Add the DNS records shown with proxy enabled (orange cloud)",
            "SSL is automatically active when proxied through Cloudflare",
            "Verify to confirm configuration",
          ],
          envVars: ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID"],
        },
        manual: {
          title: "Manual / Certbot",
          description:
            "Self-managed SSL using Let's Encrypt Certbot. Requires server access and manual certificate renewal.",
          steps: [
            "Configure DNS records as shown",
            "Run Certbot on your server to generate certificates",
            "Configure your web server (Nginx/Apache) with the certificates",
            "Set up auto-renewal with cron",
          ],
          envVars: ["CERTBOT_EMAIL", "PLATFORM_SERVER_IP", "SSL_CERT_PATH"],
        },
      },
    })
  } catch (error: any) {
    console.error("[API] Error fetching providers:", error)
    return NextResponse.json({ error: "Failed to fetch providers" }, { status: 500 })
  }
}
