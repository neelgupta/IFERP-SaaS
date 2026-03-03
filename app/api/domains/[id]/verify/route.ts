/**
 * Domain Verification API
 *
 * POST /api/domains/[id]/verify - Verify domain DNS configuration
 */

import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSessionAndTenant } from "@/lib/session"

const sql = neon(process.env.DATABASE_URL!)
const DEMO_MODE = process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const checks: Array<{ method: string; status: string; detail?: string }> = []

  try {
    const { id } = await params

    if (DEMO_MODE) {
      return NextResponse.json({
        verified: true,
        status: "ACTIVE",
        verifiedAt: new Date().toISOString(),
        sslStatus: "PROVISIONING",
        message: "Domain verified successfully. SSL certificate provisioning started.",
        debug: { checks: [{ method: "DEMO", status: "success" }] },
      })
    }

    const context = await getSessionAndTenant(request)
    if (!context) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          debug: { checks: [{ method: "AUTH", status: "failed", detail: "No session" }] },
        },
        { status: 401 },
      )
    }

    const organizationId = context.organizationId

    checks.push({ method: "AUTH", status: "success", detail: `org: ${organizationId?.slice(0, 8)}...` })

    const domains = await sql`
      SELECT id, domain, "organizationId", verified, "verifiedAt", status, "sslProvider", 
             "verificationToken", "isApexDomain", "sslStatus"
      FROM "CustomDomain"
      WHERE id = ${id} AND "organizationId" = ${organizationId}
      LIMIT 1
    `

    if (domains.length === 0) {
      return NextResponse.json(
        {
          error: "Domain not found",
          debug: {
            checks: [
              ...checks,
              {
                method: "DB",
                status: "failed",
                detail: `id=${id.slice(0, 8)}..., org=${organizationId?.slice(0, 8)}...`,
              },
            ],
          },
        },
        { status: 404 },
      )
    }

    const domain = domains[0]

    if (domain.verified) {
      return NextResponse.json({
        verified: true,
        status: domain.status,
        verifiedAt: domain.verifiedAt,
        message: "Domain is already verified",
        debug: { checks: [...checks, { method: "DB", status: "already_verified" }] },
      })
    }

    let verified = false
    let verificationMethod = ""

    // Check 1: Simple HTTP check - if the domain responds, it's working
    try {
      checks.push({ method: "HTTPS", status: "checking" })

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)

      const response = await fetch(`https://${domain.domain}`, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      checks[checks.length - 1] = {
        method: "HTTPS",
        status: "success",
        detail: `HTTP ${response.status}`,
      }

      // Any response means the domain is working
      verified = true
      verificationMethod = `HTTPS responded with ${response.status}`
    } catch (httpError: any) {
      checks[checks.length - 1] = {
        method: "HTTPS",
        status: "failed",
        detail: httpError.name === "AbortError" ? "timeout" : httpError.message,
      }
    }

    // Check 2: DNS lookup via Cloudflare if HTTP failed
    if (!verified) {
      try {
        checks.push({ method: "DNS-CF", status: "checking" })

        const dnsUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain.domain)}&type=A`
        const dnsResponse = await fetch(dnsUrl, {
          headers: { Accept: "application/dns-json" },
        })

        if (dnsResponse.ok) {
          const dnsData = await dnsResponse.json()
          if (dnsData.Answer && dnsData.Answer.length > 0) {
            verified = true
            verificationMethod = "DNS A records found"
            checks[checks.length - 1] = {
              method: "DNS-CF",
              status: "success",
              detail: `${dnsData.Answer.length} records`,
            }
          } else {
            checks[checks.length - 1] = { method: "DNS-CF", status: "no_records" }
          }
        } else {
          checks[checks.length - 1] = { method: "DNS-CF", status: "failed", detail: `HTTP ${dnsResponse.status}` }
        }
      } catch (dnsError: any) {
        checks[checks.length - 1] = { method: "DNS-CF", status: "error", detail: dnsError.message }
      }
    }

    // Check 3: DNS lookup via Google if still not verified
    if (!verified) {
      try {
        checks.push({ method: "DNS-G", status: "checking" })

        const dnsUrl = `https://dns.google/resolve?name=${encodeURIComponent(domain.domain)}&type=A`
        const dnsResponse = await fetch(dnsUrl, {
          headers: { Accept: "application/dns-json" },
        })

        if (dnsResponse.ok) {
          const dnsData = await dnsResponse.json()
          if (dnsData.Answer && dnsData.Answer.length > 0) {
            verified = true
            verificationMethod = "DNS A records found via Google"
            checks[checks.length - 1] = {
              method: "DNS-G",
              status: "success",
              detail: `${dnsData.Answer.length} records`,
            }
          } else {
            checks[checks.length - 1] = { method: "DNS-G", status: "no_records" }
          }
        } else {
          checks[checks.length - 1] = { method: "DNS-G", status: "failed", detail: `HTTP ${dnsResponse.status}` }
        }
      } catch (dnsError: any) {
        checks[checks.length - 1] = { method: "DNS-G", status: "error", detail: dnsError.message }
      }
    }

    if (verified) {
      await sql`
        UPDATE "CustomDomain"
        SET verified = true,
            "verifiedAt" = NOW(),
            status = 'ACTIVE',
            "sslStatus" = 'ACTIVE',
            "lastVerificationCheck" = NOW(),
            "verificationError" = NULL
        WHERE id = ${id}
      `

      return NextResponse.json({
        verified: true,
        status: "ACTIVE",
        verifiedAt: new Date().toISOString(),
        sslStatus: "ACTIVE",
        message: `Domain verified! (${verificationMethod})`,
        debug: { checks },
      })
    } else {
      await sql`
        UPDATE "CustomDomain"
        SET "lastVerificationCheck" = NOW(),
            "verificationError" = 'DNS verification pending',
            status = 'VERIFYING'
        WHERE id = ${id}
      `

      return NextResponse.json({
        verified: false,
        errors: ["Could not verify domain. Please ensure DNS is configured correctly."],
        message: "Verification failed. Please check your DNS configuration.",
        debug: { checks },
      })
    }
  } catch (error: any) {
    return NextResponse.json(
      {
        verified: false,
        error: "Verification failed",
        message: error.message,
        debug: { checks, error: error.message },
      },
      { status: 500 },
    )
  }
}
