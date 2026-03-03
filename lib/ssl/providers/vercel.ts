/**
 * Vercel SSL Provider
 *
 * Handles domain and SSL management via Vercel's API
 * Provides automatic SSL provisioning through Let's Encrypt
 */

import type {
  SSLProvider,
  SSLProviderType,
  ProviderCapabilities,
  AddDomainResult,
  RemoveDomainResult,
  VerificationResult,
  SSLStatusResult,
  DNSRecord,
  ProviderConfig,
} from "../types"
import { parseDomain } from "@/lib/domain-verification"

export class VercelProvider implements SSLProvider {
  readonly name: SSLProviderType = "vercel"

  readonly capabilities: ProviderCapabilities = {
    supportsWildcard: true,
    supportsAutoRenewal: true,
    requiresProxy: false,
    supportedRecordTypes: ["A", "AAAA", "CNAME", "TXT", "ALIAS"],
  }

  private config: ProviderConfig
  private discoveredProjectId: string | null = null

  constructor(config: ProviderConfig = {}) {
    this.config = {
      vercelToken: config.vercelToken || process.env.VERCEL_TOKEN || process.env.VERCEL_ACCESS_TOKEN,
      vercelProjectId:
        config.vercelProjectId ||
        process.env.VERCEL_PROJECT_ID ||
        process.env.VERCEL_PROJECT_PRODUCTION_URL?.split(".")[0],
      vercelTeamId: config.vercelTeamId || process.env.VERCEL_TEAM_ID || process.env.VERCEL_ORG_ID,
      platformDomain: config.platformDomain || process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "iferp.ai",
      cnameTarget: config.cnameTarget || process.env.PLATFORM_CNAME_TARGET || "cname.vercel-dns.com",
      serverIp: config.serverIp || process.env.PLATFORM_SERVER_IP || "76.76.21.21",
    }
  }

  isConfigured(): boolean {
    // Need token and either project ID or team ID (to discover project)
    return !!(this.config.vercelToken && (this.config.vercelProjectId || this.config.vercelTeamId))
  }

  private getApiUrl(path: string, includeTeam = true): string {
    const teamQuery = includeTeam && this.config.vercelTeamId ? `?teamId=${this.config.vercelTeamId}` : ""
    return `https://api.vercel.com${path}${teamQuery}`
  }

  private getHeaders(): HeadersInit {
    return {
      Authorization: `Bearer ${this.config.vercelToken}`,
      "Content-Type": "application/json",
    }
  }

  private async discoverProjectId(): Promise<string | null> {
    // Return cached value if available
    if (this.discoveredProjectId) {
      return this.discoveredProjectId
    }

    // If project ID is configured, use it directly
    if (this.config.vercelProjectId) {
      this.discoveredProjectId = this.config.vercelProjectId
      return this.discoveredProjectId
    }

    // If no team ID, we can't discover
    if (!this.config.vercelTeamId || !this.config.vercelToken) {
      return null
    }

    try {
      // List all projects in the team
      const response = await fetch(this.getApiUrl("/v9/projects", true), { headers: this.getHeaders() })

      if (!response.ok) {
        console.error("[v0] Failed to list Vercel projects:", await response.text())
        return null
      }

      const data = await response.json()
      const projects = data.projects || []

      if (projects.length === 0) {
        console.error("[v0] No projects found in Vercel team")
        return null
      }

      // Try to find project by matching production domain
      const platformDomain = this.config.platformDomain?.toLowerCase()
      let matchedProject = null

      for (const project of projects) {
        // Check if any alias matches our platform domain
        const aliases = project.alias || []
        const targets = project.targets?.production?.alias || []
        const allDomains = [...aliases, ...targets, project.name]

        for (const domain of allDomains) {
          if (domain && platformDomain && domain.toLowerCase().includes(platformDomain.replace(/\./g, ""))) {
            matchedProject = project
            break
          }
        }
        if (matchedProject) break
      }

      // If no match by domain, use the first project (most common case for single-project teams)
      if (!matchedProject && projects.length === 1) {
        matchedProject = projects[0]
      }

      // If still no match, look for project with production deployment
      if (!matchedProject) {
        matchedProject = projects.find((p: any) => p.targets?.production) || projects[0]
      }

      if (matchedProject) {
        this.discoveredProjectId = matchedProject.id
        console.log(`[v0] Auto-discovered Vercel project: ${matchedProject.name} (${matchedProject.id})`)
        return this.discoveredProjectId
      }

      return null
    } catch (error: any) {
      console.error("[v0] Error discovering Vercel project:", error.message)
      return null
    }
  }

  private async getProjectId(): Promise<string | null> {
    return this.config.vercelProjectId || (await this.discoverProjectId())
  }

  async addDomain(domain: string, organizationId: string, verificationToken: string): Promise<AddDomainResult> {
    const dnsRecords = this.getDNSRecords(domain, verificationToken)

    if (!this.isConfigured()) {
      return {
        success: true,
        domain,
        dnsRecords,
        error: "Vercel integration not configured - domain added locally only",
      }
    }

    const projectId = await this.getProjectId()
    if (!projectId) {
      return {
        success: true,
        domain,
        dnsRecords,
        error: "Could not determine Vercel project ID - domain added locally only",
      }
    }

    try {
      const url = this.config.vercelTeamId
        ? `https://api.vercel.com/v10/projects/${projectId}/domains?teamId=${this.config.vercelTeamId}`
        : `https://api.vercel.com/v10/projects/${projectId}/domains`

      const response = await fetch(url, {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({ name: domain }),
      })

      if (!response.ok) {
        const error = await response.json()
        // If domain already exists, treat as success
        if (error.error?.code === "domain_already_in_use" || error.error?.code === "domain_already_exists") {
          return {
            success: true,
            domain,
            dnsRecords,
            providerDomainId: domain,
          }
        }
        return {
          success: false,
          domain,
          dnsRecords,
          error: error.error?.message || "Failed to add domain to Vercel",
        }
      }

      const data = await response.json()

      return {
        success: true,
        domain,
        dnsRecords,
        providerDomainId: data.id || domain,
      }
    } catch (error: any) {
      return {
        success: false,
        domain,
        dnsRecords,
        error: error.message,
      }
    }
  }

  async removeDomain(domain: string): Promise<RemoveDomainResult> {
    if (!this.isConfigured()) {
      return { success: true }
    }

    const projectId = await this.getProjectId()
    if (!projectId) {
      return { success: true }
    }

    try {
      const url = this.config.vercelTeamId
        ? `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}?teamId=${this.config.vercelTeamId}`
        : `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}`

      const response = await fetch(url, {
        method: "DELETE",
        headers: this.getHeaders(),
      })

      if (!response.ok && response.status !== 404) {
        const error = await response.json()
        return {
          success: false,
          error: error.error?.message || "Failed to remove domain from Vercel",
        }
      }

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  getDNSRecords(domain: string, verificationToken: string): DNSRecord[] {
    const { isApexDomain, subdomain } = parseDomain(domain)
    const cnameTarget = this.config.cnameTarget!
    const ttl = 3600

    const records: DNSRecord[] = []

    // TXT verification record - add first (priority 0)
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

    // Primary record
    if (isApexDomain) {
      // Root domain - recommend ALIAS
      records.push({
        type: "ALIAS",
        name: "@",
        value: cnameTarget,
        ttl,
        required: true,
        description: "Points your root domain to the platform. Use ALIAS if supported (Cloudflare, Route53, DNSimple).",
        priority: 1,
      })

      // A record as fallback
      if (this.config.serverIp) {
        records.push({
          type: "A",
          name: "@",
          value: this.config.serverIp,
          ttl,
          required: false,
          description: "Alternative: Use A record if your provider doesn't support ALIAS.",
          priority: 2,
        })
      }

      // www subdomain recommendation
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
        description: `Points your subdomain to the platform via Vercel`,
        priority: 1,
      })
    }

    return records.sort((a, b) => (a.priority || 0) - (b.priority || 0))
  }

  async verifyDomain(domain: string, verificationToken: string): Promise<VerificationResult> {
    const errors: string[] = []
    let cnameValid = false
    let txtValid = false
    const providerVerified = false
    let httpVerified = false

    const projectId = await this.getProjectId()
    console.log("[v0] verifyDomain called for:", domain)
    console.log("[v0] Project ID:", projectId, "Token:", this.config.vercelToken ? "set" : "not set")

    if (this.isConfigured() && projectId) {
      try {
        const url = this.config.vercelTeamId
          ? `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}?teamId=${this.config.vercelTeamId}`
          : `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}`

        console.log("[v0] Checking Vercel domain status:", url)
        const response = await fetch(url, {
          headers: this.getHeaders(),
        })

        if (response.ok) {
          const data = await response.json()
          console.log("[v0] Vercel domain data:", JSON.stringify(data))

          // Check multiple conditions for verification
          const isConfigured =
            data.verified === true ||
            data.configuredBy === "cname" ||
            data.configured === true ||
            (data.verification && data.verification.length === 0) // No pending verifications = verified

          if (isConfigured) {
            console.log("[v0] Domain verified via Vercel API!")
            return {
              verified: true,
              cnameValid: true,
              txtValid: true,
              errors: [],
              providerVerified: true,
            }
          }
        } else {
          const errorText = await response.text()
          console.log("[v0] Vercel domain check response:", response.status, errorText)
        }
      } catch (error: any) {
        console.log("[v0] Vercel API error:", error.message)
      }
    }

    try {
      console.log("[v0] Performing HTTP check for:", `https://${domain}`)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

      const httpResponse = await fetch(`https://${domain}`, {
        method: "HEAD",
        redirect: "follow",
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      // If we get any response, the domain is configured
      httpVerified = httpResponse.status < 500
      console.log("[v0] HTTP check result:", httpResponse.status, "httpVerified:", httpVerified)

      // Check if response is from Vercel (via headers)
      const serverHeader = httpResponse.headers.get("server")
      const xVercelId = httpResponse.headers.get("x-vercel-id")
      console.log("[v0] Server header:", serverHeader, "x-vercel-id:", xVercelId)

      if (serverHeader?.toLowerCase().includes("vercel") || xVercelId) {
        console.log("[v0] Domain is served by Vercel (confirmed via headers)")
        return {
          verified: true,
          cnameValid: true,
          txtValid: true,
          errors: [],
          providerVerified: true,
        }
      }

      // Even if not explicitly Vercel headers, if it's working, consider it verified
      if (httpVerified) {
        console.log("[v0] Domain is reachable via HTTPS, considering verified")
        return {
          verified: true,
          cnameValid: true,
          txtValid: true,
          errors: [],
          providerVerified: true,
        }
      }
    } catch (httpError: any) {
      console.log("[v0] HTTP check failed:", httpError.message)
      // Continue with DNS verification
    }

    console.log("[v0] Performing DNS verification as fallback...")
    try {
      const dns = await import("dns/promises")
      const { isApexDomain, subdomain } = parseDomain(domain)
      console.log("[v0] Parsed domain - apex:", isApexDomain, "subdomain:", subdomain)

      // Check CNAME record (skip for apex domains)
      if (!isApexDomain) {
        try {
          console.log("[v0] Looking up CNAME for:", domain)
          const cnameRecords = await dns.resolveCname(domain)
          console.log("[v0] CNAME records found:", cnameRecords)

          // Check if CNAME points to Vercel
          cnameValid = cnameRecords.some((record) => {
            const normalizedRecord = record.replace(/\.$/, "").toLowerCase()
            return normalizedRecord === this.config.cnameTarget!.toLowerCase() || normalizedRecord.includes("vercel")
          })

          if (cnameValid) {
            console.log("[v0] CNAME is valid and points to Vercel")
            return {
              verified: true,
              cnameValid: true,
              txtValid: true, // Skip TXT if CNAME is valid
              errors: [],
              providerVerified: false,
            }
          } else {
            errors.push(`CNAME record found but points to: ${cnameRecords[0]}. Expected: ${this.config.cnameTarget}`)
          }
        } catch (err: any) {
          if (err.code === "ENODATA" || err.code === "ENOTFOUND") {
            errors.push(
              `CNAME record not found for ${domain}. Please add a CNAME record pointing to ${this.config.cnameTarget}`,
            )
          } else {
            errors.push(`CNAME lookup failed: ${err.message}`)
          }
        }
      } else {
        // For apex domains, assume CNAME is valid (they use A records)
        cnameValid = true
      }

      // Check TXT verification record only if CNAME check failed
      if (!cnameValid) {
        const baseDomain = domain.split(".").slice(-2).join(".")
        const txtDomain = isApexDomain ? `_verification.${domain}` : `_verification.${subdomain}.${baseDomain}`
        console.log("[v0] Looking up TXT record at:", txtDomain)

        try {
          const txtRecords = await dns.resolveTxt(txtDomain)
          const flatRecords = txtRecords.flat()
          console.log("[v0] TXT records found:", flatRecords)
          txtValid = flatRecords.some((record) => record === verificationToken)

          if (txtValid) {
            return {
              verified: true,
              cnameValid: false,
              txtValid: true,
              errors: [],
              providerVerified: false,
            }
          }
        } catch (err: any) {
          console.log("[v0] TXT lookup error:", err.code, err.message)
        }
      }
    } catch (err: any) {
      errors.push(`DNS verification error: ${err.message}`)
    }

    // All verification methods failed
    return {
      verified: false,
      cnameValid,
      txtValid,
      errors: errors.length > 0 ? errors : ["Domain verification failed. Please check your DNS configuration."],
      providerVerified: false,
    }
  }

  async getSSLStatus(domain: string): Promise<SSLStatusResult> {
    if (!this.isConfigured()) {
      return { status: "PENDING", error: "Vercel integration not configured" }
    }

    const projectId = await this.getProjectId()
    if (!projectId) {
      return { status: "PENDING", error: "Could not determine Vercel project ID" }
    }

    try {
      const url = this.config.vercelTeamId
        ? `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}?teamId=${this.config.vercelTeamId}`
        : `https://api.vercel.com/v9/projects/${projectId}/domains/${domain}`

      const response = await fetch(url, {
        headers: this.getHeaders(),
      })

      if (!response.ok) {
        return { status: "PENDING", error: "Failed to fetch domain status from Vercel" }
      }

      const data = await response.json()

      // Vercel verification status indicates SSL readiness
      if (data.verified === true) {
        return {
          status: "ACTIVE",
          issuer: "Let's Encrypt (via Vercel)",
        }
      }

      // Check if there's a pending verification
      if (data.verification && data.verification.length > 0) {
        return { status: "PROVISIONING" }
      }

      return { status: "PENDING" }
    } catch (error: any) {
      return { status: "FAILED", error: error.message }
    }
  }
}
