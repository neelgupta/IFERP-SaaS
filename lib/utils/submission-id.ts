/**
 * Utility functions for date-based submission ID generation
 * Format: #YYYY-MM-DD-XXXXXX (resets daily, supports 999,999 submissions per day)
 */

import { prisma } from "@/lib/db"

/**
 * Generates a new submission ID in format #YYYY-MM-DD-XXXXXX
 * Uses UTC timezone for consistent daily resets
 */
export async function generateSubmissionId(organizationId: string): Promise<string> {
  const now = new Date()
  const dateStr = now.toISOString().split("T")[0] // "2025-02-10"

  if (!prisma) {
    // In demo mode, generate random sequence number
    const randomSeq = Math.floor(Math.random() * 999) + 1
    const paddedNumber = String(randomSeq).padStart(6, "0")
    return `#${dateStr}-${paddedNumber}`
  }

  // Get start and end of today in UTC
  const startOfDay = new Date(dateStr + "T00:00:00.000Z")
  const endOfDay = new Date(dateStr + "T23:59:59.999Z")

  // Find highest sequence number for today
  const lastSubmission = await prisma.submission.findFirst({
    where: {
      organizationId, // Scope to tenant
      createdAt: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    orderBy: { dailySequenceNumber: "desc" },
    select: { dailySequenceNumber: true },
  })

  const nextNumber = lastSubmission ? lastSubmission.dailySequenceNumber + 1 : 1

  if (nextNumber > 999999) {
    throw new Error("Daily submission limit reached (999,999 submissions per day)")
  }

  const paddedNumber = String(nextNumber).padStart(6, "0")
  return `#${dateStr}-${paddedNumber}`
}

/**
 * Parses a submission ID to extract date and sequence number
 */
export function parseSubmissionId(id: string): {
  date: string
  sequenceNumber: number
  isValid: boolean
} {
  const match = id.match(/^#(\d{4}-\d{2}-\d{2})-(\d{6})$/)

  if (!match) {
    return { date: "", sequenceNumber: 0, isValid: false }
  }

  return {
    date: match[1],
    sequenceNumber: Number.parseInt(match[2], 10),
    isValid: true,
  }
}

/**
 * Formats submission ID for display
 * Options: full, short, relative
 */
export function formatSubmissionId(
  id: string,
  format: "full" | "short" | "relative" = "full",
  currentDate?: Date,
): string {
  const parsed = parseSubmissionId(id)
  if (!parsed.isValid) return id

  switch (format) {
    case "short":
      return `#...${String(parsed.sequenceNumber).padStart(6, "0").slice(-3)}`

    case "relative": {
      const today = currentDate || new Date()
      const todayStr = today.toISOString().split("T")[0]
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split("T")[0]

      if (parsed.date === todayStr) {
        return `Today #${String(parsed.sequenceNumber).padStart(6, "0")}`
      } else if (parsed.date === yesterdayStr) {
        return `Yesterday #${String(parsed.sequenceNumber).padStart(6, "0")}`
      } else {
        const date = new Date(parsed.date)
        return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} #${String(parsed.sequenceNumber).padStart(6, "0")}`
      }
    }

    case "full":
    default:
      return id
  }
}
