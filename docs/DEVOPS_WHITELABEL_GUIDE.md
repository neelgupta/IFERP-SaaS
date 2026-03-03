# DevOps Guide: SaaS White-Label Custom Domains

Complete operational guide for configuring, managing, and troubleshooting white-label custom domains in the IFERP Conference Management Platform.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Platform Configuration](#platform-configuration)
4. [Client Onboarding Flow](#client-onboarding-flow)
5. [DNS Configuration Guide](#dns-configuration-guide)
6. [SSL/TLS Certificate Management](#ssltls-certificate-management)
7. [Vercel Integration](#vercel-integration)
8. [Database Schema](#database-schema)
9. [API Reference](#api-reference)
10. [Monitoring & Health Checks](#monitoring--health-checks)
11. [Troubleshooting Runbook](#troubleshooting-runbook)
12. [Security Checklist](#security-checklist)

---

## Overview

### What is White-Label Custom Domains?

White-label custom domains allow your SaaS clients to use their own domain (e.g., `conferences.university.edu`) instead of a platform subdomain (e.g., `university.icmahcph.com`). This provides:

- **Brand consistency** - Clients see their own domain in the URL
- **Professional appearance** - No visible association with platform vendor
- **SEO benefits** - Domain authority stays with client
- **Trust** - Users recognize and trust their organization's domain

### How It Works

\`\`\`
┌─────────────────────────────────────────────────────────────────────────────┐
│                           REQUEST FLOW                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   User Browser                                                               │
│       │                                                                      │
│       │ https://conferences.university.edu/dashboard                        │
│       ▼                                                                      │
│   ┌─────────────────┐                                                        │
│   │  Client DNS     │  CNAME → proxy.icmahcph.com                           │
│   └────────┬────────┘                                                        │
│            │                                                                 │
│            ▼                                                                 │
│   ┌─────────────────┐                                                        │
│   │  Platform DNS   │  A/CNAME → Load Balancer / Server IP                  │
│   │  (Your Control) │                                                        │
│   └────────┬────────┘                                                        │
│            │                                                                 │
│            ▼                                                                 │
│   ┌─────────────────┐     ┌──────────────────┐     ┌──────────────────┐     │
│   │  Load Balancer  │────►│    Middleware    │────►│   Application    │     │
│   │  (SSL Termination)    │  (Domain Lookup) │     │  (Tenant Context)│     │
│   └─────────────────┘     └──────────────────┘     └──────────────────┘     │
│                                                                              │
│   Middleware:                                                                │
│   1. Extract hostname from request                                          │
│   2. Lookup CustomDomain in database                                        │
│   3. Verify domain is active & SSL valid                                    │
│   4. Set tenant context headers (x-tenant-id, x-custom-domain)              │
│   5. Route to organization's tenant                                         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
\`\`\`

---

## Architecture

### CNAME-Based DNS Architecture

All client domains point to a **stable CNAME target** on your platform. This architecture ensures:

| Benefit | Description |
|---------|-------------|
| **Zero client impact** | Change servers, add load balancers - clients never update DNS |
| **Single control point** | You manage underlying infrastructure |
| **Easy scaling** | Add servers behind load balancer |
| **DDoS mitigation** | Route through protection services without client changes |
| **Failover** | Automatic via load balancer health checks |

### Infrastructure Components

\`\`\`
┌─────────────────────────────────────────────────────────────────┐
│                    YOUR PLATFORM INFRASTRUCTURE                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   proxy.icmahcph.com (Stable CNAME Target)                      │
│          │                                                       │
│          │  You control this record                             │
│          ▼                                                       │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                  ROUTING OPTIONS                         │   │
│   │                                                          │   │
│   │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│   │  │   Vercel     │  │     AWS      │  │  Self-Hosted │   │   │
│   │  │  (Automatic) │  │     ALB      │  │    Server    │   │   │
│   │  └──────────────┘  └──────────────┘  └──────────────┘   │   │
│   │                                                          │   │
│   │  Vercel:                                                 │   │
│   │  - cname.vercel-dns.com                                  │   │
│   │  - Automatic SSL                                         │   │
│   │  - Edge network                                          │   │
│   │                                                          │   │
│   │  AWS ALB:                                                │   │
│   │  - alb-xxxx.region.elb.amazonaws.com                     │   │
│   │  - ACM certificates                                      │   │
│   │  - Health checks                                         │   │
│   │                                                          │   │
│   │  Self-Hosted:                                            │   │
│   │  - Direct IP (A record)                                  │   │
│   │  - Let's Encrypt SSL                                     │   │
│   │  - Nginx reverse proxy                                   │   │
│   │                                                          │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
\`\`\`

---

## Platform Configuration

### Required Environment Variables

\`\`\`env
# =============================================================================
# DOMAIN CONFIGURATION (Required)
# =============================================================================

# Your primary platform domain
NEXT_PUBLIC_PLATFORM_DOMAIN=icmahcph.com

# Stable CNAME target - ALL client domains point here
# MUST be a DNS record you control
PLATFORM_CNAME_TARGET=proxy.icmahcph.com

# =============================================================================
# VERCEL INTEGRATION (Required for Vercel hosting)
# =============================================================================

# Vercel API token with domain management permissions
# Get from: https://vercel.com/account/tokens
VERCEL_TOKEN=your_vercel_api_token

# Vercel project ID
# Get from: Project Settings > General > Project ID
VERCEL_PROJECT_ID=prj_xxxxxxxxxxxx

# Vercel team ID (if using team account)
VERCEL_TEAM_ID=team_xxxxxxxxxxxx

# =============================================================================
# LEGACY SUPPORT (Optional - Not Recommended)
# =============================================================================

# Only set if supporting root domains on providers without ALIAS support
# WARNING: Requires client DNS updates if server IP changes
# PLATFORM_SERVER_IP=52.xx.xx.xx
\`\`\`

### Initial Platform DNS Setup

Before any client can use custom domains, set up your CNAME target:

#### For Vercel Hosting (Recommended)

\`\`\`
Type: CNAME
Name: proxy
Value: cname.vercel-dns.com
TTL: 300
\`\`\`

#### For AWS ALB

\`\`\`
Type: CNAME
Name: proxy
Value: alb-xxxx.region.elb.amazonaws.com
TTL: 300
\`\`\`

#### For Direct Server

\`\`\`
Type: A
Name: proxy
Value: 52.xx.xx.xx (your server IP)
TTL: 300
\`\`\`

### Verifying Platform Setup

\`\`\`bash
# Check CNAME target resolves
dig CNAME proxy.icmahcph.com

# Expected output:
# proxy.icmahcph.com. 300 IN CNAME cname.vercel-dns.com.

# Check A record resolution (end-to-end)
dig A proxy.icmahcph.com

# Should return Vercel/ALB IPs
\`\`\`

---

## Client Onboarding Flow

### Step 1: Client Adds Domain in Admin Panel

1. Client navigates to **Settings > Domains**
2. Clicks **"Add Custom Domain"**
3. Enters their domain: `conferences.university.edu`
4. System generates unique verification token

### Step 2: System Generates DNS Configuration

The platform generates client-specific DNS instructions:

**For Subdomain (e.g., conferences.university.edu):**

| Record Type | Name/Host | Value | TTL | Required |
|-------------|-----------|-------|-----|----------|
| CNAME | conferences | proxy.icmahcph.com | 3600 | Yes |
| TXT | _verification.conferences | verify-1d61dcc76d396f8323f396be2bbd128e... | 3600 | Yes |

**For Root/Apex Domain (e.g., iferp.org):**

| Record Type | Name/Host | Value | TTL | Required |
|-------------|-----------|-------|-----|----------|
| ALIAS/ANAME | @ | proxy.icmahcph.com | 3600 | Yes |
| CNAME | www | proxy.icmahcph.com | 3600 | Optional |
| TXT | _verification | verify-1d61dcc76d396f8323f396be2bbd128e... | 3600 | Yes |

### Step 3: Client Configures DNS

Client adds records at their DNS provider. See [DNS Configuration Guide](#dns-configuration-guide).

### Step 4: Platform Verifies Domain

\`\`\`
1. Client clicks "Verify Now"
2. Platform performs DNS lookup for TXT record
3. Compares value with stored verification token
4. If match:
   - Mark domain as verified
   - Add domain to Vercel (if using Vercel)
   - Initiate SSL provisioning
5. If no match:
   - Return error with troubleshooting steps
   - Log verification attempt
\`\`\`

### Step 5: SSL Certificate Provisioning

**Vercel (Automatic):**
- Vercel automatically provisions Let's Encrypt certificate
- Usually completes in 1-5 minutes
- Automatic renewal

**Self-Hosted (Manual/Automatic):**
- Let's Encrypt via Certbot
- AWS ACM via Route53 validation
- Manual upload for purchased certificates

### Step 6: Domain Active

Once verified and SSL provisioned:
- Domain status changes to **ACTIVE**
- Traffic served with tenant branding
- Client receives confirmation email

---

## DNS Configuration Guide

### Provider-Specific Instructions

#### Cloudflare

1. Log into Cloudflare Dashboard
2. Select domain > **DNS** tab
3. Click **Add Record**

**For CNAME:**
\`\`\`
Type: CNAME
Name: conferences (or @ for root - uses CNAME flattening)
Target: proxy.icmahcph.com
Proxy status: DNS only (gray cloud) ← IMPORTANT
TTL: Auto
\`\`\`

**For TXT:**
\`\`\`
Type: TXT
Name: _verification.conferences
Content: verify-1d61dcc76d396f8323f396be2bbd128e...
TTL: Auto
\`\`\`

> **Note:** Cloudflare's CNAME flattening allows CNAME on root domains.

#### AWS Route 53

1. Go to Route 53 > Hosted Zones
2. Select domain > **Create Record**

**For CNAME (subdomain):**
\`\`\`
Record name: conferences
Record type: CNAME
Value: proxy.icmahcph.com
TTL: 3600
\`\`\`

**For ALIAS (root domain):**
\`\`\`
Record name: (leave empty for root)
Record type: A
Alias: Yes
Route traffic to: Other AWS Resource
Target: proxy.icmahcph.com
\`\`\`

**For TXT:**
\`\`\`
Record name: _verification.conferences
Record type: TXT
Value: "verify-1d61dcc76d396f8323f396be2bbd128e..."
TTL: 3600
\`\`\`

#### GoDaddy

1. Go to **My Products** > Domain > **DNS**
2. Click **Add** under Records

**For CNAME:**
\`\`\`
Type: CNAME
Host: conferences
Points to: proxy.icmahcph.com
TTL: 1 Hour
\`\`\`

**For TXT:**
\`\`\`
Type: TXT
Host: _verification.conferences
TXT Value: verify-1d61dcc76d396f8323f396be2bbd128e...
TTL: 1 Hour
\`\`\`

> **Note:** GoDaddy does not support ALIAS for root domains. Use `www` subdomain or redirect.

#### Namecheap

1. Go to **Domain List** > **Manage** > **Advanced DNS**
2. Click **Add New Record**

**For CNAME:**
\`\`\`
Type: CNAME Record
Host: conferences
Value: proxy.icmahcph.com
TTL: Automatic
\`\`\`

**For TXT:**
\`\`\`
Type: TXT Record
Host: _verification.conferences
Value: verify-1d61dcc76d396f8323f396be2bbd128e...
TTL: Automatic
\`\`\`

#### Google Domains / Squarespace

1. Go to **DNS** settings
2. Click **Manage custom records**

**For CNAME:**
\`\`\`
Host name: conferences
Type: CNAME
TTL: 3600
Data: proxy.icmahcph.com
\`\`\`

**For TXT:**
\`\`\`
Host name: _verification.conferences
Type: TXT
TTL: 3600
Data: verify-1d61dcc76d396f8323f396be2bbd128e...
\`\`\`

### Root Domain Support Matrix

| Provider | ALIAS Support | Alternative |
|----------|---------------|-------------|
| Cloudflare | Yes (CNAME flattening) | Use CNAME with proxy off |
| AWS Route 53 | Yes (Alias record) | - |
| DNSimple | Yes (ANAME) | - |
| GoDaddy | No | Use www + redirect |
| Namecheap | No | Use www + redirect |
| Google Domains | No | Use www + redirect |
| Hover | No | Use www + redirect |

---

## SSL/TLS Certificate Management

### Vercel (Automatic)

Vercel handles SSL automatically:
- Provisions Let's Encrypt certificate on domain addition
- Auto-renews before expiration
- Supports wildcard for subdomains

**Check SSL status via API:**
\`\`\`bash
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v9/projects/$PROJECT_ID/domains/conferences.university.edu"
\`\`\`

### Self-Hosted (Let's Encrypt)

**Install Certbot:**
\`\`\`bash
sudo apt install certbot python3-certbot-nginx
\`\`\`

**Obtain certificate:**
\`\`\`bash
sudo certbot certonly --nginx -d conferences.university.edu
\`\`\`

**Auto-renewal (already configured by Certbot):**
\`\`\`bash
# Test renewal
sudo certbot renew --dry-run

# Check timer
sudo systemctl status certbot.timer
\`\`\`

### Certificate Status Values

| Status | Description | Action |
|--------|-------------|--------|
| `PENDING` | Awaiting verification | Complete DNS setup |
| `PROVISIONING` | Certificate being issued | Wait 1-5 minutes |
| `ACTIVE` | Certificate valid and active | None |
| `FAILED` | Provisioning failed | Check DNS, retry |
| `EXPIRED` | Certificate expired | Renew immediately |

---

## Vercel Integration

### Adding Domain to Vercel

**Automatic (via API on verification):**
\`\`\`typescript
// Called after TXT verification succeeds
const response = await fetch(
  `https://api.vercel.com/v10/projects/${projectId}/domains`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${vercelToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name: 'conferences.university.edu' })
  }
)
\`\`\`

**Manual (via Vercel Dashboard):**
1. Go to Project > **Settings** > **Domains**
2. Enter domain and click **Add**
3. Follow DNS instructions shown

### Checking Domain Status

\`\`\`bash
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v9/projects/$PROJECT_ID/domains/conferences.university.edu"
\`\`\`

**Response:**
\`\`\`json
{
  "name": "conferences.university.edu",
  "verified": true,
  "verification": [
    {
      "type": "TXT",
      "domain": "_vercel.conferences.university.edu",
      "value": "vc-domain-verify=..."
    }
  ],
  "sslCertificate": {
    "status": "active",
    "expiresAt": "2025-04-01T00:00:00Z"
  }
}
\`\`\`

### Removing Domain from Vercel

\`\`\`bash
curl -X DELETE \
  -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v9/projects/$PROJECT_ID/domains/conferences.university.edu"
\`\`\`

---

## Database Schema

### CustomDomain Table

\`\`\`sql
CREATE TABLE "CustomDomain" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
    "organizationId" TEXT NOT NULL,
    
    -- Domain Information
    "domain" TEXT UNIQUE NOT NULL,
    "isApexDomain" BOOLEAN DEFAULT false,
    "subdomain" TEXT,
    "baseDomain" TEXT NOT NULL,
    
    -- Verification
    "verificationToken" TEXT UNIQUE NOT NULL,
    "verified" BOOLEAN DEFAULT false,
    "verifiedAt" TIMESTAMP,
    "verificationMethod" TEXT DEFAULT 'dns_txt',
    "lastVerificationCheck" TIMESTAMP,
    "verificationError" TEXT,
    
    -- SSL/TLS
    "sslStatus" TEXT DEFAULT 'PENDING',
    "sslIssuedAt" TIMESTAMP,
    "sslExpiresAt" TIMESTAMP,
    "sslProvider" TEXT,
    
    -- DNS Configuration
    "dnsRecordsJson" JSONB,
    "cnameTarget" TEXT,
    
    -- Status
    "status" TEXT DEFAULT 'PENDING',
    "isPrimary" BOOLEAN DEFAULT false,
    
    -- Timestamps
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT "CustomDomain_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE
);

CREATE INDEX "CustomDomain_organizationId_idx" ON "CustomDomain"("organizationId");
CREATE INDEX "CustomDomain_domain_idx" ON "CustomDomain"("domain");
CREATE INDEX "CustomDomain_status_idx" ON "CustomDomain"("status");
\`\`\`

### DomainVerificationLog Table

\`\`\`sql
CREATE TABLE "DomainVerificationLog" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
    "customDomainId" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "method" TEXT NOT NULL,
    "expectedValue" TEXT,
    "actualValue" TEXT,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT "DomainVerificationLog_customDomainId_fkey" 
        FOREIGN KEY ("customDomainId") REFERENCES "CustomDomain"("id") ON DELETE CASCADE
);

CREATE INDEX "DomainVerificationLog_customDomainId_idx" ON "DomainVerificationLog"("customDomainId");
\`\`\`

---

## API Reference

### POST /api/domains - Add Domain

\`\`\`bash
curl -X POST https://api.yourplatform.com/api/domains \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"domain": "conferences.university.edu"}'
\`\`\`

**Response (201 Created):**
\`\`\`json
{
  "id": "clx1234567890",
  "domain": "conferences.university.edu",
  "status": "PENDING",
  "verificationToken": "verify-1d61dcc76d396f8323f396be2bbd128e...",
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
        "value": "verify-1d61dcc76d396f8323f396be2bbd128e...",
        "ttl": 3600,
        "required": true
      }
    ]
  }
}
\`\`\`

### POST /api/domains/:id/verify - Verify Domain

\`\`\`bash
curl -X POST https://api.yourplatform.com/api/domains/clx1234567890/verify \
  -H "Authorization: Bearer $TOKEN"
\`\`\`

**Response (200 OK - Success):**
\`\`\`json
{
  "verified": true,
  "status": "ACTIVE",
  "verifiedAt": "2025-01-02T12:00:00Z",
  "sslStatus": "PROVISIONING"
}
\`\`\`

**Response (200 OK - Failure):**
\`\`\`json
{
  "verified": false,
  "error": "TXT record not found",
  "errorCode": "NXDOMAIN",
  "troubleshooting": [
    "Ensure the TXT record is added to _verification.conferences",
    "DNS propagation can take up to 48 hours",
    "Check for typos in the record value"
  ]
}
\`\`\`

### GET /api/domains - List Domains

\`\`\`bash
curl https://api.yourplatform.com/api/domains \
  -H "Authorization: Bearer $TOKEN"
\`\`\`

**Response:**
\`\`\`json
{
  "domains": [
    {
      "id": "clx1234567890",
      "domain": "conferences.university.edu",
      "status": "ACTIVE",
      "verified": true,
      "verifiedAt": "2025-01-02T12:00:00Z",
      "sslStatus": "ACTIVE",
      "sslExpiresAt": "2025-04-01T00:00:00Z",
      "isPrimary": true
    }
  ]
}
\`\`\`

### DELETE /api/domains/:id - Remove Domain

\`\`\`bash
curl -X DELETE https://api.yourplatform.com/api/domains/clx1234567890 \
  -H "Authorization: Bearer $TOKEN"
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "message": "Domain removed successfully"
}
\`\`\`

---

## Monitoring & Health Checks

### Domain Health Check Endpoint

\`\`\`bash
# Check specific domain
curl https://api.yourplatform.com/api/domains/clx1234567890/health
\`\`\`

**Response:**
\`\`\`json
{
  "domain": "conferences.university.edu",
  "dns": {
    "cname": { "status": "ok", "value": "proxy.icmahcph.com" },
    "txt": { "status": "ok", "value": "verify-..." }
  },
  "ssl": {
    "status": "active",
    "expiresAt": "2025-04-01T00:00:00Z",
    "daysUntilExpiry": 89
  },
  "application": {
    "status": "ok",
    "responseTime": 145
  }
}
\`\`\`

### Monitoring Queries

**Domains expiring soon:**
\`\`\`sql
SELECT domain, ssl_expires_at, organization_id
FROM "CustomDomain"
WHERE ssl_status = 'ACTIVE'
  AND ssl_expires_at < NOW() + INTERVAL '30 days'
ORDER BY ssl_expires_at ASC;
\`\`\`

**Failed verifications (last 24h):**
\`\`\`sql
SELECT cd.domain, dvl.error_message, dvl.created_at
FROM "DomainVerificationLog" dvl
JOIN "CustomDomain" cd ON cd.id = dvl.custom_domain_id
WHERE dvl.success = false
  AND dvl.created_at > NOW() - INTERVAL '24 hours'
ORDER BY dvl.created_at DESC;
\`\`\`

**Domains by status:**
\`\`\`sql
SELECT status, COUNT(*) as count
FROM "CustomDomain"
GROUP BY status;
\`\`\`

### Alerting Recommendations

| Alert | Condition | Severity |
|-------|-----------|----------|
| SSL Expiring | `ssl_expires_at < NOW() + 7 days` | Critical |
| SSL Expiring Soon | `ssl_expires_at < NOW() + 30 days` | Warning |
| Verification Failed | `status = 'FAILED'` for > 24h | Warning |
| Domain Inactive | `status != 'ACTIVE'` for > 7 days | Info |

---

## Troubleshooting Runbook

### Issue: CNAME Not Resolving

**Symptoms:**
- Verification fails with "CNAME not found"
- `dig CNAME domain.example.com` returns NXDOMAIN

**Diagnostic Steps:**
\`\`\`bash
# 1. Check CNAME record
dig CNAME conferences.university.edu

# 2. Check with specific DNS server
dig CNAME conferences.university.edu @8.8.8.8

# 3. Check propagation worldwide
# Use https://www.whatsmydns.net/#CNAME/conferences.university.edu
\`\`\`

**Resolution:**
1. Verify record value is exactly `proxy.icmahcph.com` (no trailing dot unless provider requires it)
2. Wait for DNS propagation (up to 48 hours)
3. Check DNS provider for typos
4. Ensure no conflicting A record exists

### Issue: TXT Verification Failing

**Symptoms:**
- "Verify Now" returns error
- TXT record not found

**Diagnostic Steps:**
\`\`\`bash
# 1. Check TXT record
dig TXT _verification.conferences.university.edu

# 2. Check full record path
dig TXT _verification.conferences.university.edu @8.8.8.8

# 3. Verify token value
echo "Expected: verify-1d61dcc76d396f8323f396be2bbd128e..."
\`\`\`

**Resolution:**
1. Ensure record name includes `_verification.` prefix
2. Check token value is exact (no extra spaces)
3. Some providers require quotes around TXT values
4. Wait for propagation and retry

### Issue: Root Domain Not Working

**Symptoms:**
- `example.com` not accessible
- CNAME won't work on root domain

**Diagnostic Steps:**
\`\`\`bash
# 1. Check if provider supports ALIAS
# See Root Domain Support Matrix above

# 2. Check current records
dig ANY example.com

# 3. Check A record if using direct IP
dig A example.com
\`\`\`

**Resolution:**
1. Use ALIAS/ANAME if provider supports
2. Otherwise, use `www` subdomain as primary
3. Set up redirect from root to www at DNS level
4. For legacy support, use A record with `PLATFORM_SERVER_IP`

### Issue: SSL Certificate Not Provisioning

**Symptoms:**
- Status stuck on "PROVISIONING"
- SSL errors when accessing domain

**Diagnostic Steps:**
\`\`\`bash
# 1. Check Vercel domain status
curl -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v9/projects/$PROJECT_ID/domains/conferences.university.edu"

# 2. Check ACME challenge (if using Let's Encrypt)
dig TXT _acme-challenge.conferences.university.edu

# 3. Test HTTPS directly
curl -vI https://conferences.university.edu
\`\`\`

**Resolution:**
1. Ensure CNAME is pointing correctly
2. Wait 5-10 minutes for Vercel provisioning
3. For self-hosted, run `certbot` manually
4. Check firewall allows HTTP-01 challenge (port 80)

### Issue: Domain Showing Wrong Tenant

**Symptoms:**
- Domain loads but shows wrong organization
- Branding is incorrect

**Diagnostic Steps:**
\`\`\`sql
-- Check domain mapping
SELECT cd.domain, cd.organization_id, o.name
FROM "CustomDomain" cd
JOIN "Organization" o ON o.id = cd.organization_id
WHERE cd.domain = 'conferences.university.edu';
\`\`\`

**Resolution:**
1. Verify domain is mapped to correct organization
2. Check middleware is setting correct `x-tenant-id` header
3. Clear CDN/edge cache if applicable
4. Verify only one CustomDomain record exists for this domain

---

## Security Checklist

### Pre-Deployment

- [ ] `PLATFORM_CNAME_TARGET` set to your controlled DNS record
- [ ] `VERCEL_TOKEN` has minimum required permissions
- [ ] Verification tokens use cryptographically secure random generation
- [ ] Rate limiting configured on verification endpoints

### Domain Verification

- [ ] TXT record verification required before activation
- [ ] Verification tokens are unique per domain
- [ ] Failed verification attempts are logged
- [ ] Domain ownership re-verified periodically (optional)

### SSL/TLS

- [ ] Minimum TLS 1.2 enforced
- [ ] HSTS header configured
- [ ] SSL certificate expiry monitored
- [ ] Auto-renewal configured

### Access Control

- [ ] Only organization admins can manage domains
- [ ] Domain changes logged in audit trail
- [ ] API endpoints require authentication
- [ ] Cross-tenant access prevented

### Monitoring

- [ ] SSL expiry alerts configured
- [ ] Verification failure alerts configured
- [ ] Domain status dashboard available
- [ ] Regular security audits scheduled

---

## Quick Reference

### Common DNS Records

\`\`\`
# Subdomain
conferences.university.edu  CNAME  proxy.icmahcph.com
_verification.conferences.university.edu  TXT  verify-xxx...

# Root Domain (with ALIAS support)
university.edu  ALIAS  proxy.icmahcph.com
www.university.edu  CNAME  proxy.icmahcph.com
_verification.university.edu  TXT  verify-xxx...
\`\`\`

### Status Flow

\`\`\`
PENDING → VERIFYING → ACTIVE
              ↓
           FAILED → (retry) → VERIFYING
              
ACTIVE → SUSPENDED (manual) → ACTIVE
\`\`\`

### Environment Variables Quick Reference

| Variable | Required | Example |
|----------|----------|---------|
| `NEXT_PUBLIC_PLATFORM_DOMAIN` | Yes | `icmahcph.com` |
| `PLATFORM_CNAME_TARGET` | Yes | `proxy.icmahcph.com` |
| `VERCEL_TOKEN` | For Vercel | `xxx` |
| `VERCEL_PROJECT_ID` | For Vercel | `prj_xxx` |
| `PLATFORM_SERVER_IP` | Legacy only | `52.xx.xx.xx` |

---

*Last updated: January 2025*
*Version: 1.0.0*
