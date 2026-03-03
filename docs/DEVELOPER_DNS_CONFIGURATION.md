# Developer Guide: DNS Configuration & Custom Domains

Complete technical documentation for implementing and managing custom domain whitelabeling in the ICMAHCPH Conference Management Platform.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Environment Configuration](#environment-configuration)
3. [Database Schema](#database-schema)
4. [Migration Guide](#migration-guide)
5. [API Reference](#api-reference)
6. [Client Integration Flow](#client-integration-flow)
7. [Middleware Configuration](#middleware-configuration)
8. [SSL/TLS Management](#ssltls-management)
9. [Troubleshooting](#troubleshooting)
10. [Security Considerations](#security-considerations)

---

## Architecture Overview

### CNAME-Based DNS Architecture

The platform uses a **stable CNAME target** architecture where all client domains point to a single DNS entry that you control. This ensures infrastructure changes never require client DNS updates.

\`\`\`
┌─────────────────────────────────────────────────────────────────────────┐
│                        CLIENT DNS CONFIGURATION                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  conferences.university.edu                                             │
│         │                                                               │
│         │ CNAME                                                         │
│         ▼                                                               │
│  proxy.icmahcph.com (Stable CNAME Target)                              │
│         │                                                               │
│         │ (You control this - A/CNAME record)                          │
│         ▼                                                               │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    YOUR INFRASTRUCTURE                          │   │
│  │                                                                  │   │
│  │   Option A: Load Balancer                                       │   │
│  │   proxy.icmahcph.com → alb-xxx.elb.amazonaws.com                │   │
│  │                                                                  │   │
│  │   Option B: Direct Server                                       │   │
│  │   proxy.icmahcph.com → 52.xx.xx.xx (A record)                   │   │
│  │                                                                  │   │
│  │   Option C: CDN                                                 │   │
│  │   proxy.icmahcph.com → dxxx.cloudfront.net                      │   │
│  │                                                                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
\`\`\`

### Why CNAME-Based?

| Scenario | IP-Based (A Record) | CNAME-Based |
|----------|---------------------|-------------|
| Add Load Balancer | All clients must update DNS | No change needed |
| Migrate to new server | All clients must update DNS | Update only your proxy record |
| Scale horizontally | Not possible | Automatic via LB |
| DDoS mitigation | Must update all client DNS | Update only your proxy |
| Failover | Manual intervention | Automatic |

---

## Environment Configuration

### Required Environment Variables

\`\`\`env
# =============================================================================
# PLATFORM DOMAIN CONFIGURATION
# =============================================================================

# Primary platform domain (your SaaS domain)
NEXT_PUBLIC_PLATFORM_DOMAIN=icmahcph.com

# Stable CNAME target - ALL client domains point here
# You MUST create this DNS record on your domain first
PLATFORM_CNAME_TARGET=proxy.icmahcph.com

# =============================================================================
# OPTIONAL: Legacy Support (Not Recommended)
# =============================================================================

# Only set if supporting root domains on providers without ALIAS support
# WARNING: Requires client DNS updates if IP changes
# PLATFORM_SERVER_IP=52.xx.xx.xx
\`\`\`

### Your Platform DNS Setup (Required First)

Before any client can use custom domains, you MUST set up the CNAME target on YOUR domain:

#### AWS Application Load Balancer

\`\`\`
Type: CNAME
Name: proxy.icmahcph.com
Value: alb-xxxx.region.elb.amazonaws.com
TTL: 300
\`\`\`

#### AWS CloudFront

\`\`\`
Type: CNAME
Name: proxy.icmahcph.com
Value: dxxxxxxxxxxxx.cloudfront.net
TTL: 300
\`\`\`

#### Direct Server (EC2, VPS, etc.)

\`\`\`
Type: A
Name: proxy.icmahcph.com
Value: 52.xx.xx.xx
TTL: 300
\`\`\`

#### DigitalOcean Load Balancer

\`\`\`
Type: CNAME
Name: proxy.icmahcph.com
Value: lb-xxxx.digitalocean.com
TTL: 300
\`\`\`

---

## Database Schema

### CustomDomain Table

\`\`\`sql
CREATE TABLE "CustomDomain" (
    "id" TEXT PRIMARY KEY,
    "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
    
    -- Domain Information
    "domain" TEXT UNIQUE NOT NULL,        -- e.g., "conferences.university.edu"
    "isApexDomain" BOOLEAN DEFAULT false, -- true for root domains like "example.com"
    "subdomain" TEXT,                      -- e.g., "conferences"
    "baseDomain" TEXT NOT NULL,            -- e.g., "university.edu"
    
    -- Verification
    "verificationToken" TEXT UNIQUE NOT NULL,
    "verified" BOOLEAN DEFAULT false,
    "verifiedAt" TIMESTAMP,
    "verificationMethod" TEXT DEFAULT 'dns_txt',
    "lastVerificationCheck" TIMESTAMP,
    "verificationError" TEXT,
    
    -- SSL/TLS
    "sslStatus" TEXT DEFAULT 'PENDING',    -- PENDING, PROVISIONING, ACTIVE, FAILED, EXPIRED
    "sslIssuedAt" TIMESTAMP,
    "sslExpiresAt" TIMESTAMP,
    "sslProvider" TEXT,                    -- letsencrypt, aws_acm, cloudflare
    
    -- DNS Configuration
    "dnsRecordsJson" JSONB,               -- Snapshot of required DNS records
    "cnameTarget" TEXT,                    -- The CNAME target used
    "isLegacyARecord" BOOLEAN DEFAULT false,
    "dnsRecordType" TEXT DEFAULT 'CNAME',
    
    -- Status
    "status" TEXT DEFAULT 'PENDING',       -- PENDING, VERIFYING, ACTIVE, FAILED, SUSPENDED
    "isPrimary" BOOLEAN DEFAULT false,
    
    -- Metadata
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    "createdBy" TEXT
);
\`\`\`

### Prisma Model

\`\`\`prisma
model CustomDomain {
  id                    String       @id @default(cuid())
  organizationId        String
  organization          Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  
  domain                String       @unique
  isApexDomain          Boolean      @default(false)
  subdomain             String?
  baseDomain            String
  
  verificationToken     String       @unique
  verified              Boolean      @default(false)
  verifiedAt            DateTime?
  verificationMethod    String       @default("dns_txt")
  lastVerificationCheck DateTime?
  verificationError     String?
  
  sslStatus             SslStatus    @default(PENDING)
  sslIssuedAt           DateTime?
  sslExpiresAt          DateTime?
  sslProvider           String?
  
  dnsRecordsJson        Json?
  cnameTarget           String?
  isLegacyARecord       Boolean      @default(false)
  dnsRecordType         String       @default("CNAME")
  
  status                DomainStatus @default(PENDING)
  isPrimary             Boolean      @default(false)
  
  createdAt             DateTime     @default(now())
  updatedAt             DateTime     @updatedAt
  createdBy             String?
  
  @@index([organizationId])
  @@index([domain])
  @@index([status])
  @@index([verified])
  @@index([cnameTarget])
}

enum SslStatus {
  PENDING
  PROVISIONING
  ACTIVE
  FAILED
  EXPIRED
}

enum DomainStatus {
  PENDING
  VERIFYING
  ACTIVE
  FAILED
  SUSPENDED
}
\`\`\`

---

## Migration Guide

### Step 1: Run Migrations

\`\`\`bash
# Using psql directly
psql -h your-host -U your-user -d your-database -f scripts/migrations/run-all-migrations.sql

# Or run individual migrations
psql -f scripts/migrations/001-custom-domains-init.sql
psql -f scripts/migrations/002-domain-verification-logs.sql
psql -f scripts/migrations/003-platform-config.sql
\`\`\`

### Step 2: Sync Prisma Schema

\`\`\`bash
# Generate Prisma Client
npx prisma generate

# Verify schema matches database
npx prisma db pull

# Push any remaining changes
npx prisma db push
\`\`\`

### Step 3: Seed Development Data (Optional)

\`\`\`bash
npx ts-node scripts/migrations/seed-custom-domains.ts
\`\`\`

---

## API Reference

### POST /api/domains - Add Custom Domain

\`\`\`typescript
// Request
{
  "domain": "conferences.university.edu"
}

// Response
{
  "id": "cuid_xxx",
  "domain": "conferences.university.edu",
  "verificationToken": "verify-abc123...",
  "status": "PENDING",
  "dnsConfiguration": {
    "records": [
      {
        "type": "CNAME",
        "name": "conferences",
        "value": "proxy.icmahcph.com",
        "ttl": 3600,
        "required": true
      },
      {
        "type": "TXT",
        "name": "_verification.conferences",
        "value": "verify-abc123...",
        "ttl": 3600,
        "required": true
      }
    ]
  }
}
\`\`\`

### POST /api/domains/:id/verify - Verify Domain

\`\`\`typescript
// Response (success)
{
  "verified": true,
  "status": "ACTIVE",
  "verifiedAt": "2025-01-01T00:00:00Z"
}

// Response (failure)
{
  "verified": false,
  "error": "TXT record not found",
  "errorCode": "NXDOMAIN"
}
\`\`\`

### GET /api/domains - List Domains

\`\`\`typescript
// Response
{
  "domains": [
    {
      "id": "cuid_xxx",
      "domain": "conferences.university.edu",
      "verified": true,
      "status": "ACTIVE",
      "isPrimary": true,
      "sslStatus": "ACTIVE"
    }
  ]
}
\`\`\`

### DELETE /api/domains/:id - Remove Domain

\`\`\`typescript
// Response
{
  "success": true,
  "message": "Domain removed successfully"
}
\`\`\`

---

## Client Integration Flow

### Step 1: Client Adds Domain

1. Navigate to **Settings > Domains** in admin panel
2. Click **"Add Custom Domain"**
3. Enter domain (e.g., `conferences.university.edu`)
4. System generates verification token and DNS configuration

### Step 2: Client Configures DNS

#### For Subdomains (Recommended)

Client adds to their DNS provider:

\`\`\`
Type: CNAME
Name: conferences
Value: proxy.icmahcph.com
TTL: 3600

Type: TXT
Name: _verification.conferences
Value: verify-abc123def456...
TTL: 3600
\`\`\`

#### For Root/Apex Domains

**Option A: ALIAS/ANAME (Cloudflare, Route53, DNSimple)**
\`\`\`
Type: ALIAS
Name: @
Value: proxy.icmahcph.com
TTL: 3600
\`\`\`

**Option B: A Record (Legacy - Not Recommended)**
\`\`\`
Type: A
Name: @
Value: 52.xx.xx.xx
TTL: 3600
\`\`\`

### Step 3: Platform Verifies

1. System performs DNS lookup for TXT record
2. Compares value with stored verification token
3. On match: marks domain as verified
4. Initiates SSL certificate provisioning

### Step 4: SSL Provisioning

1. Request certificate from provider (Let's Encrypt, ACM)
2. Complete DNS or HTTP challenge
3. Install certificate
4. Mark domain as ACTIVE

### Step 5: Domain Active

Traffic to custom domain is now served by the platform with:
- Tenant-specific branding
- SSL encryption
- Proper routing via middleware

---

## Middleware Configuration

\`\`\`typescript
// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  
  // Skip for platform domains
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || 'icmahcph.com'
  if (hostname.endsWith(platformDomain)) {
    return NextResponse.next()
  }
  
  // Lookup custom domain
  const customDomain = await prisma.customDomain.findUnique({
    where: { 
      domain: hostname,
      verified: true,
      status: 'ACTIVE'
    },
    include: { organization: true }
  })
  
  if (!customDomain) {
    // Domain not found or not verified
    return NextResponse.redirect(new URL('/domain-not-found', request.url))
  }
  
  // Set tenant context headers
  const response = NextResponse.next()
  response.headers.set('x-tenant-id', customDomain.organizationId)
  response.headers.set('x-custom-domain', hostname)
  
  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
\`\`\`

---

## SSL/TLS Management

### Supported Providers

| Provider | Auto-Renewal | Wildcard | Setup |
|----------|--------------|----------|-------|
| Let's Encrypt | Yes | Yes (DNS-01) | Automatic |
| AWS ACM | Yes | Yes | Requires Route53 or validation |
| Cloudflare | Yes | Yes | Requires Cloudflare proxy |

### Let's Encrypt Integration (Recommended)

\`\`\`typescript
// lib/ssl/letsencrypt.ts
import * as acme from 'acme-client'

export async function provisionCertificate(domain: string) {
  const client = new acme.Client({
    directoryUrl: acme.directory.letsencrypt.production,
    accountKey: await acme.crypto.createPrivateKey()
  })
  
  // Create order
  const order = await client.createOrder({
    identifiers: [{ type: 'dns', value: domain }]
  })
  
  // Get DNS challenge
  const authorizations = await client.getAuthorizations(order)
  const challenge = authorizations[0].challenges.find(c => c.type === 'dns-01')
  
  // Return challenge for DNS configuration
  return {
    challengeType: 'dns-01',
    recordName: `_acme-challenge.${domain}`,
    recordValue: await client.getChallengeKeyAuthorization(challenge)
  }
}
\`\`\`

### Certificate Renewal Cron Job

\`\`\`typescript
// app/api/cron/ssl-renewal/route.ts
export async function GET() {
  const expiringDomains = await prisma.customDomain.findMany({
    where: {
      sslStatus: 'ACTIVE',
      sslExpiresAt: {
        lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      }
    }
  })
  
  for (const domain of expiringDomains) {
    await renewCertificate(domain)
  }
  
  return Response.json({ renewed: expiringDomains.length })
}
\`\`\`

---

## Troubleshooting

### Common Issues

#### 1. "CNAME not resolving"

\`\`\`bash
# Check CNAME record
dig CNAME conferences.university.edu

# Expected output:
# conferences.university.edu. 3600 IN CNAME proxy.icmahcph.com.
\`\`\`

**Solutions:**
- Verify record value is exactly `proxy.icmahcph.com`
- Remove trailing dot if DNS provider adds one automatically
- Wait for DNS propagation (up to 48 hours)

#### 2. "TXT verification failing"

\`\`\`bash
# Check TXT record
dig TXT _verification.conferences.university.edu

# Expected output:
# _verification.conferences.university.edu. 3600 IN TXT "verify-abc123..."
\`\`\`

**Solutions:**
- Ensure token value is exact (no extra spaces/quotes)
- Some providers require TXT values in quotes
- Check record name includes `_verification.` prefix

#### 3. "Root domain not working"

**Cause:** Root/apex domains cannot use CNAME records (DNS specification)

**Solutions:**
1. Use ALIAS/ANAME if provider supports it
2. Use `www` subdomain as primary
3. Set up redirect from root to www at hosting level

#### 4. "SSL certificate not provisioning"

\`\`\`bash
# Check DNS propagation for ACME challenge
dig TXT _acme-challenge.conferences.university.edu
\`\`\`

**Solutions:**
- Ensure HTTP-01 challenge endpoint is accessible
- For DNS-01, verify challenge TXT record is set
- Check firewall allows ACME verification

### DNS Propagation Check

\`\`\`typescript
// lib/dns/check.ts
import { resolve } from 'dns/promises'

export async function checkDNSPropagation(domain: string, expectedCname: string) {
  try {
    const records = await resolve(domain, 'CNAME')
    return records.some(r => r.replace(/\.$/, '') === expectedCname)
  } catch (error) {
    if (error.code === 'ENODATA') return false
    throw error
  }
}

export async function checkTXTRecord(domain: string, expectedValue: string) {
  try {
    const records = await resolve(`_verification.${domain}`, 'TXT')
    return records.flat().some(r => r === expectedValue)
  } catch (error) {
    if (error.code === 'ENODATA') return false
    throw error
  }
}
\`\`\`

---

## Security Considerations

### Domain Verification

- **Unique Tokens:** Each domain gets a cryptographically unique verification token
- **Token Format:** `verify-{sha256_hash}` using domain + orgId + timestamp + random bytes
- **Expiration:** Tokens do not expire but can be regenerated
- **Rate Limiting:** Verification checks are rate-limited per domain

### SSL/TLS

- **Minimum TLS Version:** TLS 1.2 required, TLS 1.3 preferred
- **Certificate Transparency:** All certificates logged to CT logs
- **HSTS:** Strict-Transport-Security header enforced
- **Auto-Renewal:** Certificates renewed 30 days before expiration

### Access Control

- Only organization admins can add/remove custom domains
- Domain changes are audit logged
- Verification status visible in admin panel
- Email notifications sent on domain status changes

### Preventing Domain Hijacking

1. Verification token proves domain ownership
2. Only verified domains are activated
3. Domain status checked on every request
4. Suspended domains immediately stop serving traffic

---

## Appendix: DNS Provider Guides

### Cloudflare
1. Go to DNS settings for your domain
2. Add CNAME record with proxy disabled (DNS only)
3. Add TXT record for verification
4. Cloudflare CNAME flattening works for root domains

### AWS Route 53
1. Go to Hosted Zones > Select domain
2. Create CNAME record set
3. For root domain, use ALIAS record type
4. Add TXT record for verification

### GoDaddy
1. Go to Domain Settings > DNS Management
2. Add CNAME record (cannot use @ for CNAME)
3. For root domain, use www and set up forwarding
4. Add TXT record for verification

### Google Domains
1. Go to DNS settings
2. Add Custom Records > CNAME
3. Root domains require A record (use PLATFORM_SERVER_IP)
4. Add TXT record for verification

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-01-01 | Initial CNAME-based architecture |
| 1.0.1 | 2025-01-01 | Added verification logs table |
| 1.0.2 | 2025-01-01 | Added platform config table |
\`\`\`

\`\`\`env file="" isHidden
