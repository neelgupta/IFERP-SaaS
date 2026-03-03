import { type NextRequest, NextResponse } from "next/server"
import { detectContactInfo } from "@/lib/messaging/contact-detection"
import { logContactViolation } from "@/lib/messaging/audit-logger"

// POST - Log a contact violation attempt
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { organizationId, userId, userName, userEmail, threadId, content, wasBlocked = true } = body

    if (!organizationId || !userId || !userName || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Detect violations in content
    const detection = detectContactInfo(content)

    if (!detection.hasViolations) {
      return NextResponse.json({
        hasViolations: false,
        violations: [],
      })
    }

    // Log each violation
    const violationIds: string[] = []
    for (const violation of detection.violations) {
      const id = await logContactViolation({
        organizationId,
        userId,
        userName,
        userEmail,
        threadId,
        messageDraftContent: content,
        violationType: violation.type,
        detectedContent: violation.content,
        detectionPattern: violation.pattern,
        wasBlocked,
        ipAddress: request.headers.get("x-forwarded-for") || undefined,
        userAgent: request.headers.get("user-agent") || undefined,
      })
      violationIds.push(id)
    }

    return NextResponse.json({
      hasViolations: true,
      violations: detection.violations,
      violationIds,
      message: wasBlocked ? "Contact information detected and blocked" : "Contact information detected and logged",
    })
  } catch (error) {
    console.error("[API] Error logging violation:", error)
    return NextResponse.json({ error: "Failed to log violation" }, { status: 500 })
  }
}

// GET - Check content for violations (without logging)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const content = searchParams.get("content")

  if (!content) {
    return NextResponse.json({ error: "Content parameter required" }, { status: 400 })
  }

  const detection = detectContactInfo(content)

  return NextResponse.json({
    hasViolations: detection.hasViolations,
    violations: detection.violations.map((v) => ({
      type: v.type,
      content: v.content,
    })),
    redactedContent: detection.redactedContent,
  })
}
