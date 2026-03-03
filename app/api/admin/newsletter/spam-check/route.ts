import { type NextRequest, NextResponse } from "next/server"
import { getSessionAndTenant } from "@/lib/api-helpers"
import { hasRole } from "@/lib/auth"

interface SpamIssue {
  category: "authentication" | "content" | "links" | "html" | "blacklist" | "other"
  severity: "critical" | "warning" | "pass"
  title: string
  description: string
  fix?: string
}

function parseMailTesterResults(scoreData: any): SpamIssue[] {
  const issues: SpamIssue[] = []

  // Authentication checks
  if (scoreData.spf !== undefined) {
    issues.push({
      category: "authentication",
      severity: scoreData.spf >= 1 ? "pass" : "critical",
      title: "SPF Record",
      description: scoreData.spf >= 1 ? "SPF record is properly configured" : "SPF record is missing or misconfigured",
      fix: scoreData.spf < 1 ? "Add an SPF TXT record to your DNS: v=spf1 include:sendgrid.net ~all" : undefined,
    })
  }

  if (scoreData.dkim !== undefined) {
    issues.push({
      category: "authentication",
      severity: scoreData.dkim >= 1 ? "pass" : "critical",
      title: "DKIM Signature",
      description: scoreData.dkim >= 1 ? "DKIM signature is valid" : "DKIM signature is missing or invalid",
      fix: scoreData.dkim < 1 ? "Configure DKIM signing in SendGrid and add the CNAME records to your DNS" : undefined,
    })
  }

  if (scoreData.dmarc !== undefined) {
    issues.push({
      category: "authentication",
      severity: scoreData.dmarc >= 1 ? "pass" : "warning",
      title: "DMARC Policy",
      description: scoreData.dmarc >= 1 ? "DMARC policy is configured" : "DMARC policy is not configured",
      fix:
        scoreData.dmarc < 1
          ? "Add a DMARC TXT record: v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com"
          : undefined,
    })
  }

  // Content checks
  if (scoreData.spamassassin !== undefined) {
    const spamScore = Number.parseFloat(scoreData.spamassassin) || 0
    issues.push({
      category: "content",
      severity: spamScore <= 2 ? "pass" : spamScore <= 5 ? "warning" : "critical",
      title: "SpamAssassin Score",
      description: spamScore <= 2 ? `Low spam score (${spamScore})` : `High spam score (${spamScore})`,
      fix:
        spamScore > 2
          ? "Avoid spam trigger words, reduce image-to-text ratio, and ensure proper formatting"
          : undefined,
    })
  }

  // Link checks
  if (scoreData.links !== undefined) {
    const brokenLinks = scoreData.brokenLinks || 0
    issues.push({
      category: "links",
      severity: brokenLinks === 0 ? "pass" : "warning",
      title: "Link Validation",
      description: brokenLinks === 0 ? "All links are valid" : `${brokenLinks} broken link(s) detected`,
      fix: brokenLinks > 0 ? "Check and fix all URLs in your email content" : undefined,
    })
  }

  // Blacklist checks
  if (scoreData.blacklists !== undefined) {
    const blacklisted = scoreData.blacklistedCount || 0
    issues.push({
      category: "blacklist",
      severity: blacklisted === 0 ? "pass" : "critical",
      title: "Blacklist Status",
      description: blacklisted === 0 ? "Not listed on any blacklists" : `Listed on ${blacklisted} blacklist(s)`,
      fix:
        blacklisted > 0
          ? "Contact the blacklist providers to request removal and review your sending practices"
          : undefined,
    })
  }

  // HTML checks
  if (scoreData.html !== undefined) {
    issues.push({
      category: "html",
      severity: scoreData.html >= 1 ? "pass" : "warning",
      title: "HTML Quality",
      description: scoreData.html >= 1 ? "HTML structure is valid" : "HTML has issues that may affect rendering",
      fix:
        scoreData.html < 1
          ? "Ensure all HTML tags are properly closed, add alt text to images, and use inline CSS"
          : undefined,
    })
  }

  return issues
}

function generateIssuesFromScore(score: number): SpamIssue[] {
  const issues: SpamIssue[] = []

  // Authentication (typically the most important factors)
  issues.push({
    category: "authentication",
    severity: score >= 8 ? "pass" : score >= 5 ? "warning" : "critical",
    title: "Email Authentication",
    description:
      score >= 8 ? "Email authentication appears properly configured" : "Email authentication may need attention",
    fix: score < 8 ? "Verify SPF, DKIM, and DMARC records are properly configured in your DNS" : undefined,
  })

  // Content quality
  issues.push({
    category: "content",
    severity: score >= 7 ? "pass" : "warning",
    title: "Content Quality",
    description: score >= 7 ? "Content passes spam filters" : "Content may trigger spam filters",
    fix:
      score < 7
        ? "Avoid spam trigger words like 'FREE', 'URGENT', excessive caps, and too many exclamation marks"
        : undefined,
  })

  // Text to image ratio
  issues.push({
    category: "content",
    severity: score >= 6 ? "pass" : "warning",
    title: "Text-to-Image Ratio",
    description: score >= 6 ? "Good balance of text and images" : "Consider adjusting text-to-image ratio",
    fix:
      score < 6
        ? "Add more text content. Aim for at least 500 characters of text and avoid image-only emails"
        : undefined,
  })

  // Links
  issues.push({
    category: "links",
    severity: "pass",
    title: "Link Check",
    description: "View full report for detailed link analysis",
  })

  return issues
}

export async function POST(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { mailTesterApiKey, subject, htmlContent, fromEmail, fromName } = body

    if (!mailTesterApiKey) {
      return NextResponse.json({ error: "Mail-tester API key required" }, { status: 400 })
    }

    // Step 1: Get a unique test email address from Mail-tester
    const getAddressResponse = await fetch(`https://www.mail-tester.com/api/get-address?apikey=${mailTesterApiKey}`, {
      method: "GET",
    })

    if (!getAddressResponse.ok) {
      return NextResponse.json({
        success: false,
        error: "Failed to get Mail-tester address. Check your API key.",
      })
    }

    const addressData = await getAddressResponse.json()
    const testEmail = addressData.email
    const reportId = addressData.id

    if (!testEmail) {
      return NextResponse.json({
        success: false,
        error: "Failed to get test email address from Mail-tester",
      })
    }

    return NextResponse.json({
      success: true,
      testEmail,
      reportId,
      reportUrl: `https://www.mail-tester.com/${reportId}`,
      message: "Send a test email to this address, then check the report URL",
    })
  } catch (error) {
    console.error("[v0] Spam check error:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to initiate spam check",
    })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { session, tenant } = await getSessionAndTenant(request)

    if (!session || !tenant || !hasRole(session, ["ADMIN", "SALES_TEAM"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const reportId = searchParams.get("reportId")
    const apiKey = searchParams.get("apiKey")

    if (!reportId || !apiKey) {
      return NextResponse.json({ error: "Report ID and API key required" }, { status: 400 })
    }

    // Get the spam score from Mail-tester
    const scoreResponse = await fetch(`https://www.mail-tester.com/api/get-score?apikey=${apiKey}&id=${reportId}`, {
      method: "GET",
    })

    if (!scoreResponse.ok) {
      return NextResponse.json({
        success: false,
        error: "Failed to get spam score. The email may not have been received yet.",
        status: "PENDING",
      })
    }

    const scoreData = await scoreResponse.json()
    const score = Number.parseFloat(scoreData.score) || 0

    let issues: SpamIssue[]
    if (scoreData.spf !== undefined || scoreData.dkim !== undefined) {
      issues = parseMailTesterResults(scoreData)
    } else {
      issues = generateIssuesFromScore(score)
    }

    return NextResponse.json({
      success: true,
      score,
      maxScore: 10,
      reportUrl: `https://www.mail-tester.com/${reportId}`,
      issues,
      rawDetails: scoreData,
    })
  } catch (error) {
    console.error("[v0] Get spam score error:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to retrieve spam score",
    })
  }
}
