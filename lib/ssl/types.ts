/**
 * SSL Provider Types and Interfaces
 *
 * Defines the contract for SSL providers and related types
 */

/**
 * SSL Provider type identifier
 */
export type SSLProviderType = "vercel" | "cloudflare" | "manual"

/**
 * Domain status types
 */
export type DomainStatus = "PENDING" | "VERIFYING" | "ACTIVE" | "FAILED" | "SUSPENDED"

/**
 * SSL certificate status types
 */
export type SSLStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED" | "EXPIRED"

/**
 * DNS record type for configuration
 */
export interface DNSRecord {
  type: "A" | "AAAA" | "CNAME" | "TXT" | "ALIAS" | "ANAME"
  name: string
  value: string
  ttl: number
  required: boolean
  description: string
  priority?: number
}

/**
 * Result from adding a domain
 */
export interface AddDomainResult {
  success: boolean
  domain: string
  dnsRecords: DNSRecord[]
  providerDomainId?: string
  error?: string
}

/**
 * Result from removing a domain
 */
export interface RemoveDomainResult {
  success: boolean
  error?: string
}

/**
 * DNS verification result
 */
export interface VerificationResult {
  verified: boolean
  cnameValid: boolean
  txtValid: boolean
  errors: string[]
  providerVerified?: boolean
}

/**
 * SSL status check result
 */
export interface SSLStatusResult {
  status: SSLStatus
  expiresAt?: Date
  issuer?: string
  error?: string
}

/**
 * Provider capabilities
 */
export interface ProviderCapabilities {
  supportsWildcard: boolean
  supportsAutoRenewal: boolean
  requiresProxy: boolean
  supportedRecordTypes: DNSRecord["type"][]
}

/**
 * Provider configuration options
 */
export interface ProviderConfig {
  // Vercel
  vercelToken?: string
  vercelProjectId?: string
  vercelTeamId?: string

  // Cloudflare
  cloudflareApiToken?: string
  cloudflareZoneId?: string
  cloudflareAccountId?: string

  // Manual/Certbot
  certbotEmail?: string
  certbotWebroot?: string
  sslCertPath?: string

  // Common
  platformDomain?: string
  cnameTarget?: string
  serverIp?: string
}

/**
 * SSL Provider Interface
 *
 * All SSL providers must implement this interface
 */
export interface SSLProvider {
  /**
   * Provider name for identification
   */
  readonly name: SSLProviderType

  /**
   * Provider capabilities
   */
  readonly capabilities: ProviderCapabilities

  /**
   * Add a domain to the provider
   */
  addDomain(domain: string, organizationId: string, verificationToken: string): Promise<AddDomainResult>

  /**
   * Remove a domain from the provider
   */
  removeDomain(domain: string): Promise<RemoveDomainResult>

  /**
   * Get DNS records that need to be configured
   */
  getDNSRecords(domain: string, verificationToken: string): DNSRecord[]

  /**
   * Verify domain DNS configuration
   */
  verifyDomain(domain: string, verificationToken: string): Promise<VerificationResult>

  /**
   * Get current SSL certificate status
   */
  getSSLStatus(domain: string): Promise<SSLStatusResult>

  /**
   * Check if the provider is properly configured
   */
  isConfigured(): boolean
}

/**
 * Domain data structure for database
 */
export interface DomainData {
  id: string
  organizationId: string
  domain: string
  isApexDomain: boolean
  subdomain: string | null
  baseDomain: string
  verificationToken: string
  verified: boolean
  verifiedAt: Date | null
  status: DomainStatus
  sslStatus: SSLStatus
  sslProvider: SSLProviderType
  providerDomainId: string | null
  providerConfig: Record<string, unknown> | null
  isPrimary: boolean
  cnameTarget: string
  dnsRecordType: string
  createdAt: Date
  updatedAt: Date
}
