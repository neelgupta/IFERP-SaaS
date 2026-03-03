/**
 * Manual/Certbot SSL Provider
 *
 * For self-hosted environments where SSL is managed manually
 * via Certbot, custom certificates, or other tools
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

export class ManualProvider implements SSLProvider {
  readonly name: SSLProviderType = "manual"

  readonly capabilities: ProviderCapabilities = {
    supportsWildcard: true,
    supportsAutoRenewal: false, // Requires external cron/automation
    requiresProxy: false,
    supportedRecordTypes: ["A", "AAAA", "CNAME", "TXT", "ALIAS"],
  }

  private config: ProviderConfig

  constructor(config: ProviderConfig = {}) {
    this.config = {
      certbotEmail: config.certbotEmail || process.env.CERTBOT_EMAIL,
      certbotWebroot: config.certbotWebroot || process.env.CERTBOT_WEBROOT || "/var/www/certbot",
      sslCertPath: config.sslCertPath || process.env.SSL_CERT_PATH || "/etc/letsencrypt/live",
      platformDomain: config.platformDomain || process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "platform.com",
      cnameTarget: config.cnameTarget || process.env.PLATFORM_CNAME_TARGET,
      serverIp: config.serverIp || process.env.PLATFORM_SERVER_IP,
    }

    if (!this.config.cnameTarget) {
      this.config.cnameTarget = `cname.${this.config.platformDomain}`
    }
  }

  isConfigured(): boolean {
    // Manual provider is always "configured" - it just provides instructions
    return true
  }

  async addDomain(domain: string, organizationId: string, verificationToken: string): Promise<AddDomainResult> {
    const dnsRecords = this.getDNSRecords(domain, verificationToken)

    // Manual provider doesn't actually add domains anywhere
    // It just provides DNS records for the user to configure manually
    return {
      success: true,
      domain,
      dnsRecords,
    }
  }

  async removeDomain(domain: string): Promise<RemoveDomainResult> {
    // Manual provider doesn't manage domains externally
    // User must manually remove DNS records and certificates
    return { success: true }
  }

  getDNSRecords(domain: string, verificationToken: string): DNSRecord[] {
    const { isApexDomain, subdomain } = parseDomain(domain)
    const cnameTarget = this.config.cnameTarget!
    const serverIp = this.config.serverIp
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

    if (isApexDomain) {
      // Root domain options
      if (serverIp) {
        records.push({
          type: "A",
          name: "@",
          value: serverIp,
          ttl,
          required: true,
          description: "Points your root domain to the server IP address.",
          priority: 1,
        })
      }

      records.push({
        type: "CNAME",
        name: "www",
        value: cnameTarget,
        ttl,
        required: false,
        description: "Recommended: Add www subdomain for better compatibility.",
        priority: 2,
      })
    } else {
      // Subdomain - prefer CNAME
      records.push({
        type: "CNAME",
        name: subdomain || "@",
        value: cnameTarget,
        ttl,
        required: true,
        description: `Points your subdomain to ${cnameTarget}`,
        priority: 1,
      })
    }

    return records.sort((a, b) => (a.priority || 0) - (b.priority || 0))
  }

  async verifyDomain(domain: string, verificationToken: string): Promise<VerificationResult> {
    const errors: string[] = []
    let cnameValid = false
    let txtValid = false

    try {
      const dns = await import("dns/promises")
      const { isApexDomain, subdomain } = parseDomain(domain)

      // Check CNAME or A record
      if (!isApexDomain) {
        try {
          const cnameRecords = await dns.resolveCname(domain)
          cnameValid = cnameRecords.some(
            (record) => record.replace(/\.$/, "").toLowerCase() === this.config.cnameTarget!.toLowerCase(),
          )
          if (!cnameValid && cnameRecords.length > 0) {
            errors.push(`CNAME record found but points to: ${cnameRecords[0]}`)
          }
        } catch (err: any) {
          if (err.code === "ENODATA" || err.code === "ENOTFOUND") {
            errors.push("CNAME record not found")
          } else {
            errors.push(`CNAME lookup failed: ${err.message}`)
          }
        }
      } else {
        // For apex domains, check A record
        try {
          const aRecords = await dns.resolve4(domain)
          if (this.config.serverIp) {
            cnameValid = aRecords.includes(this.config.serverIp)
            if (!cnameValid) {
              errors.push(`A record found but points to: ${aRecords[0]}`)
            }
          } else {
            // If no server IP configured, just check if A record exists
            cnameValid = aRecords.length > 0
          }
        } catch (err: any) {
          errors.push("A record not found for apex domain")
        }
      }

      // Check TXT verification record
      const baseDomain = domain.split(".").slice(-2).join(".")
      const txtDomain = isApexDomain ? `_verification.${domain}` : `_verification.${subdomain}.${baseDomain}`

      try {
        const txtRecords = await dns.resolveTxt(txtDomain)
        const flatRecords = txtRecords.flat()
        txtValid = flatRecords.some((record) => record === verificationToken)
        if (!txtValid && flatRecords.length > 0) {
          errors.push("TXT record found but value doesn't match")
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

  async getSSLStatus(domain: string): Promise<SSLStatusResult> {
    // For manual provider, we try to check if the certificate exists on the filesystem
    // This only works if the code is running on the same server as the certificates

    try {
      const fs = await import("fs/promises")
      const path = await import("path")

      const certPath = path.join(this.config.sslCertPath!, domain, "fullchain.pem")

      try {
        const certStat = await fs.stat(certPath)

        if (certStat.isFile()) {
          // Read certificate to check expiration
          const certContent = await fs.readFile(certPath, "utf-8")

          // Basic check for certificate validity
          // In production, you'd use a proper X.509 parser
          const certMatch = certContent.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/)

          if (certMatch) {
            return {
              status: "ACTIVE",
              issuer: "Let's Encrypt (via Certbot)",
            }
          }
        }
      } catch {
        // Certificate file doesn't exist
      }

      return {
        status: "PENDING",
        error: "Certificate not found. Run certbot to generate SSL certificate.",
      }
    } catch (error: any) {
      // Filesystem access not available (e.g., serverless environment)
      return {
        status: "PENDING",
        error: "Unable to check certificate status in this environment",
      }
    }
  }

  /**
   * Get certbot command for generating certificate
   */
  getCertbotCommand(domain: string): string {
    const email = this.config.certbotEmail || "admin@example.com"
    const webroot = this.config.certbotWebroot

    return `certbot certonly --webroot -w ${webroot} -d ${domain} --email ${email} --agree-tos --non-interactive`
  }

  /**
   * Get certbot renewal command
   */
  getCertbotRenewalCommand(): string {
    return "certbot renew --quiet"
  }

  /**
   * Get nginx configuration snippet for the domain
   */
  getNginxConfig(domain: string): string {
    const certPath = this.config.sslCertPath

    return `
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${domain};

    ssl_certificate ${certPath}/${domain}/fullchain.pem;
    ssl_certificate_key ${certPath}/${domain}/privkey.pem;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:50m;
    ssl_session_tickets off;

    # Modern configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # HSTS
    add_header Strict-Transport-Security "max-age=63072000" always;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name ${domain};
    return 301 https://$server_name$request_uri;
}
`.trim()
  }
}
