/**
 * Cloudflare SSL Provider
 *
 * Handles domain and SSL management via Cloudflare's API
 * Provides free SSL through Cloudflare's proxy with Universal SSL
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

export class CloudflareProvider implements SSLProvider {
  readonly name: SSLProviderType = "cloudflare"

  readonly capabilities: ProviderCapabilities = {
    supportsWildcard: true,
    supportsAutoRenewal: true,
    requiresProxy: true, // Cloudflare works as a reverse proxy
    supportedRecordTypes: ["A", "AAAA", "CNAME", "TXT"],
  }

  private config: ProviderConfig

  constructor(config: ProviderConfig = {}) {
    this.config = {
      cloudflareApiToken: config.cloudflareApiToken || process.env.CLOUDFLARE_API_TOKEN,
      cloudflareZoneId: config.cloudflareZoneId || process.env.CLOUDFLARE_ZONE_ID,
      cloudflareAccountId: config.cloudflareAccountId || process.env.CLOUDFLARE_ACCOUNT_ID,
      platformDomain: config.platformDomain || process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "platform.com",
      cnameTarget: config.cnameTarget || process.env.PLATFORM_CNAME_TARGET,
      serverIp: config.serverIp || process.env.PLATFORM_SERVER_IP,
    }

    if (!this.config.cnameTarget) {
      this.config.cnameTarget = `cname.${this.config.platformDomain}`
    }
  }

  isConfigured(): boolean {
    return !!(this.config.cloudflareApiToken && this.config.cloudflareZoneId)
  }

  private getApiUrl(path: string): string {
    return `https://api.cloudflare.com/client/v4${path}`
  }

  private getHeaders(): HeadersInit {
    return {
      Authorization: `Bearer ${this.config.cloudflareApiToken}`,
      "Content-Type": "application/json",
    }
  }

  async addDomain(domain: string, organizationId: string, verificationToken: string): Promise<AddDomainResult> {
    const dnsRecords = this.getDNSRecords(domain, verificationToken)

    if (!this.isConfigured()) {
      return {
        success: true,
        domain,
        dnsRecords,
        error: "Cloudflare integration not configured - configure DNS manually",
      }
    }

    try {
      // For Cloudflare, we add DNS records to the zone
      // The domain should already be added to Cloudflare's zone
      const { isApexDomain, subdomain } = parseDomain(domain)
      const recordName = isApexDomain ? "@" : subdomain || "@"

      // Add CNAME record (proxied through Cloudflare)
      const cnameResponse = await fetch(this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records`), {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({
          type: isApexDomain ? "A" : "CNAME",
          name: recordName,
          content: isApexDomain ? this.config.serverIp : this.config.cnameTarget,
          proxied: true, // Enable Cloudflare proxy for SSL
          ttl: 1, // Auto TTL when proxied
        }),
      })

      if (!cnameResponse.ok) {
        const error = await cnameResponse.json()
        // If record already exists, that's okay
        if (!error.errors?.[0]?.message?.includes("already exists")) {
          return {
            success: false,
            domain,
            dnsRecords,
            error: error.errors?.[0]?.message || "Failed to add DNS record to Cloudflare",
          }
        }
      }

      // Add TXT verification record
      const txtName = isApexDomain ? "_verification" : `_verification.${subdomain}`
      const txtResponse = await fetch(this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records`), {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({
          type: "TXT",
          name: txtName,
          content: verificationToken,
          ttl: 3600,
        }),
      })

      let providerDomainId: string | undefined

      if (txtResponse.ok) {
        const txtData = await txtResponse.json()
        providerDomainId = txtData.result?.id
      }

      return {
        success: true,
        domain,
        dnsRecords,
        providerDomainId,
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

    try {
      // Find and delete DNS records for this domain
      const { isApexDomain, subdomain } = parseDomain(domain)
      const recordName = isApexDomain ? domain : `${subdomain}.${domain.split(".").slice(-2).join(".")}`

      // List DNS records for this name
      const listResponse = await fetch(
        this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records?name=${recordName}`),
        { headers: this.getHeaders() },
      )

      if (listResponse.ok) {
        const listData = await listResponse.json()
        const records = listData.result || []

        // Delete each record
        for (const record of records) {
          await fetch(this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records/${record.id}`), {
            method: "DELETE",
            headers: this.getHeaders(),
          })
        }
      }

      // Also delete TXT verification record
      const txtName = isApexDomain
        ? `_verification.${domain}`
        : `_verification.${subdomain}.${domain.split(".").slice(-2).join(".")}`
      const txtListResponse = await fetch(
        this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records?name=${txtName}&type=TXT`),
        { headers: this.getHeaders() },
      )

      if (txtListResponse.ok) {
        const txtListData = await txtListResponse.json()
        for (const record of txtListData.result || []) {
          await fetch(this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records/${record.id}`), {
            method: "DELETE",
            headers: this.getHeaders(),
          })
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

    // TXT verification record first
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

    // For Cloudflare, we recommend using their proxy
    if (isApexDomain) {
      // Root domain - use A record with Cloudflare proxy
      if (this.config.serverIp) {
        records.push({
          type: "A",
          name: "@",
          value: this.config.serverIp,
          ttl: 1, // Auto when proxied
          required: true,
          description: "Points your root domain to the platform. Enable Cloudflare proxy (orange cloud) for SSL.",
          priority: 1,
        })
      }

      // www subdomain
      records.push({
        type: "CNAME",
        name: "www",
        value: cnameTarget,
        ttl: 1,
        required: false,
        description: "Recommended: Add www subdomain with Cloudflare proxy enabled.",
        priority: 2,
      })
    } else {
      // Subdomain - use CNAME with Cloudflare proxy
      records.push({
        type: "CNAME",
        name: subdomain || "@",
        value: cnameTarget,
        ttl: 1,
        required: true,
        description: `Points your subdomain to the platform. Enable Cloudflare proxy (orange cloud) for SSL.`,
        priority: 1,
      })
    }

    return records.sort((a, b) => (a.priority || 0) - (b.priority || 0))
  }

  async verifyDomain(domain: string, verificationToken: string): Promise<VerificationResult> {
    const errors: string[] = []
    let cnameValid = false
    let txtValid = false
    let providerVerified = false

    // Check if DNS records exist in Cloudflare
    if (this.isConfigured()) {
      try {
        const { isApexDomain, subdomain } = parseDomain(domain)

        // Check main record
        const recordName = isApexDomain ? domain : `${subdomain}.${domain.split(".").slice(-2).join(".")}`
        const recordResponse = await fetch(
          this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records?name=${recordName}`),
          { headers: this.getHeaders() },
        )

        if (recordResponse.ok) {
          const recordData = await recordResponse.json()
          const records = recordData.result || []
          cnameValid = records.length > 0 && records.some((r: any) => r.proxied === true)

          if (cnameValid) {
            providerVerified = true
          }
        }

        // Check TXT record
        const txtName = isApexDomain
          ? `_verification.${domain}`
          : `_verification.${subdomain}.${domain.split(".").slice(-2).join(".")}`

        const txtResponse = await fetch(
          this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records?name=${txtName}&type=TXT`),
          { headers: this.getHeaders() },
        )

        if (txtResponse.ok) {
          const txtData = await txtResponse.json()
          const txtRecords = txtData.result || []
          txtValid = txtRecords.some((r: any) => r.content === verificationToken)
        }
      } catch (error: any) {
        errors.push(`Cloudflare API error: ${error.message}`)
      }
    }

    // Fallback to DNS verification if Cloudflare API not configured
    if (!this.isConfigured()) {
      try {
        const dns = await import("dns/promises")
        const { isApexDomain, subdomain } = parseDomain(domain)

        // Check CNAME/A record
        if (!isApexDomain) {
          try {
            const cnameRecords = await dns.resolveCname(domain)
            cnameValid = cnameRecords.length > 0
          } catch {
            // Try A record
            try {
              const aRecords = await dns.resolve4(domain)
              cnameValid = aRecords.length > 0
            } catch {
              errors.push("No CNAME or A record found")
            }
          }
        } else {
          try {
            const aRecords = await dns.resolve4(domain)
            cnameValid = aRecords.length > 0
          } catch {
            errors.push("No A record found for apex domain")
          }
        }

        // Check TXT record
        const baseDomain = domain.split(".").slice(-2).join(".")
        const txtDomain = isApexDomain ? `_verification.${domain}` : `_verification.${subdomain}.${baseDomain}`

        try {
          const txtRecords = await dns.resolveTxt(txtDomain)
          const flatRecords = txtRecords.flat()
          txtValid = flatRecords.some((record) => record === verificationToken)
        } catch {
          errors.push("TXT verification record not found")
        }
      } catch (err: any) {
        errors.push(`DNS verification error: ${err.message}`)
      }
    }

    return {
      verified: cnameValid && txtValid,
      cnameValid,
      txtValid,
      errors,
      providerVerified,
    }
  }

  async getSSLStatus(domain: string): Promise<SSLStatusResult> {
    if (!this.isConfigured()) {
      return { status: "PENDING", error: "Cloudflare integration not configured" }
    }

    try {
      // Check if the domain has proxied DNS records (which means SSL is active)
      const { isApexDomain, subdomain } = parseDomain(domain)
      const recordName = isApexDomain ? domain : `${subdomain}.${domain.split(".").slice(-2).join(".")}`

      const response = await fetch(
        this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/dns_records?name=${recordName}`),
        { headers: this.getHeaders() },
      )

      if (!response.ok) {
        return { status: "PENDING", error: "Failed to fetch DNS records from Cloudflare" }
      }

      const data = await response.json()
      const records = data.result || []

      // If any record is proxied, SSL is active through Cloudflare
      const isProxied = records.some((r: any) => r.proxied === true)

      if (isProxied) {
        return {
          status: "ACTIVE",
          issuer: "Cloudflare Universal SSL",
        }
      }

      // Check zone SSL settings
      const sslResponse = await fetch(this.getApiUrl(`/zones/${this.config.cloudflareZoneId}/settings/ssl`), {
        headers: this.getHeaders(),
      })

      if (sslResponse.ok) {
        const sslData = await sslResponse.json()
        const sslMode = sslData.result?.value

        if (sslMode && sslMode !== "off") {
          return {
            status: "PROVISIONING",
            issuer: "Cloudflare Universal SSL",
          }
        }
      }

      return { status: "PENDING" }
    } catch (error: any) {
      return { status: "FAILED", error: error.message }
    }
  }
}
