# Custom Domains Setup Guide

This guide explains how to configure custom domain support for the ICMAHCPH Conference Management Platform.

## Overview

The platform supports whitelabel custom domains, allowing organizations to use their own domain (e.g., `conferences.university.edu`) instead of a platform subdomain (e.g., `university.icmahcph.com`).

## Architecture: CNAME-Based DNS

All client domains point to a **stable CNAME target** on your platform domain. This architecture ensures:

- **No client impact** when you change servers, add load balancers, or migrate hosting
- **Single point of control** - you manage the underlying infrastructure
- **Better flexibility** for scaling and failover

\`\`\`
Client Domain                     Your Infrastructure
─────────────────────────────────────────────────────────
conferences.university.edu        
       │                          
       │ CNAME                    
       ▼                          
proxy.icmahcph.com ──────────────► Your Load Balancer / Server
       │                                    │
       │ (You control this)                 ▼
       │                          ┌─────────────────────┐
       └─────────────────────────►│   ALB / CloudFront  │
                                  │   or Direct Server  │
                                  └─────────────────────┘
\`\`\`

## Environment Variables

### Required Variables

\`\`\`env
# Your primary platform domain
NEXT_PUBLIC_PLATFORM_DOMAIN=icmahcph.com

# Stable CNAME target - ALL client domains point here
# You MUST create this DNS record on your domain
PLATFORM_CNAME_TARGET=proxy.icmahcph.com
\`\`\`

### Your Platform DNS Setup

Before clients can use custom domains, set up this record on YOUR domain:

| Record Type | Name | Value | Purpose |
|-------------|------|-------|---------|
| A or CNAME | `proxy.icmahcph.com` | Your server IP or ALB DNS | Entry point you control |

**Examples by hosting:**

| Hosting | proxy.icmahcph.com Points To |
|---------|------------------------------|
| AWS ALB | `alb-xxxx.region.elb.amazonaws.com` (CNAME) |
| AWS CloudFront | `dxxxx.cloudfront.net` (CNAME) |
| EC2 / VPS | `52.xx.xx.xx` (A record) |
| DigitalOcean LB | `lb-xxxx.digitalocean.com` (CNAME) |

### Legacy: Server IP (Deprecated)

\`\`\`env
# Only set if supporting root domains on providers without ALIAS support
# NOT RECOMMENDED - requires client DNS updates if IP changes
PLATFORM_SERVER_IP=52.xx.xx.xx
\`\`\`

## Client DNS Configuration

### For Subdomains (Recommended)

Example: `conferences.university.edu`

\`\`\`
Type: CNAME
Host: conferences
Value: proxy.icmahcph.com
TTL: 3600

Type: TXT
Host: _verification.conferences
Value: verify-{unique_token}
TTL: 3600
\`\`\`

### For Root/Apex Domains

Example: `university-conf.com`

**Option 1: ALIAS/ANAME (Recommended)**
\`\`\`
Type: ALIAS (or ANAME)
Host: @
Value: proxy.icmahcph.com
TTL: 3600

Type: TXT
Host: _verification
Value: verify-{unique_token}
TTL: 3600
\`\`\`

**Option 2: A Record (Legacy - Not Recommended)**
\`\`\`
Type: A
Host: @
Value: 52.xx.xx.xx (your server IP)
TTL: 3600
\`\`\`

> **Warning:** A records require manual updates if your server IP changes.

### Provider Support for Root Domains

| Provider | ALIAS Support | Alternative |
|----------|---------------|-------------|
| AWS Route 53 | Yes (called "Alias") | - |
| Cloudflare | Yes (CNAME flattening) | - |
| DNSimple | Yes (ANAME) | - |
| GoDaddy | No | Use www subdomain |
| Namecheap | No | Use www subdomain |
| Google Domains | No | Use www subdomain |

## Database Schema

### Prisma Model

\`\`\`prisma
model CustomDomain {
  id                String   @id @default(cuid())
  organizationId    String
  domain            String   @unique
  verificationToken String
  verified          Boolean  @default(false)
  verifiedAt        DateTime?
  sslStatus         String   @default("pending") // pending, provisioning, active, failed
  sslExpiresAt      DateTime?
  isPrimary         Boolean  @default(false)
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@index([organizationId])
  @@index([domain])
}
\`\`\`

### SQL Migration

\`\`\`sql
CREATE TABLE "CustomDomain" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "domain" TEXT NOT NULL UNIQUE,
    "verificationToken" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "sslStatus" TEXT NOT NULL DEFAULT 'pending',
    "sslExpiresAt" TIMESTAMP(3),
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomDomain_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE
);

CREATE INDEX "CustomDomain_organizationId_idx" ON "CustomDomain"("organizationId");
CREATE INDEX "CustomDomain_domain_idx" ON "CustomDomain"("domain");
\`\`\`

## Verification Flow

\`\`\`
1. Client adds domain in Settings → Domains
2. Platform generates unique verification token
3. Platform displays DNS configuration with CNAME to proxy.icmahcph.com
4. Client adds DNS records at their provider
5. Platform verifies TXT record via DNS lookup
6. SSL certificate provisioned
7. Domain activated
\`\`\`

## Middleware Configuration

\`\`\`typescript
// middleware.ts
export async function middleware(request: NextRequest) {
  const hostname = request.headers.get('host')
  
  // Check if custom domain
  const customDomain = await lookupCustomDomain(hostname)
  
  if (customDomain && customDomain.verified) {
    // Rewrite to organization's tenant
    const url = request.nextUrl.clone()
    url.pathname = `/${customDomain.organizationId}${url.pathname}`
    return NextResponse.rewrite(url)
  }
  
  // Handle platform subdomains...
}
\`\`\`

## Troubleshooting

### "CNAME not resolving"

1. Check DNS propagation: `dig CNAME conferences.university.edu`
2. Ensure value is exactly `proxy.icmahcph.com` (no trailing dot for most providers)
3. Wait up to 48 hours for full propagation

### "Root domain not working"

1. Verify your provider supports ALIAS/ANAME records
2. If not, use `www` subdomain as primary
3. Set up redirect from root to www at DNS/hosting level

### "Verification failing"

1. Check TXT record: `dig TXT _verification.conferences.university.edu`
2. Ensure token value is exact (no extra spaces)
3. Some providers require quotes around TXT values

## Security

- Each domain gets a unique verification token
- Only verified domains are activated
- SSL is required for all custom domains
- Domain changes are audit logged
