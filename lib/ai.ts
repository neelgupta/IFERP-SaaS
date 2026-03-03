import { generateObject } from "ai"
import { gateway } from "@ai-sdk/gateway"
import { z } from "zod"

/**
 * Extract keywords from paper abstract using AI
 * Falls back gracefully if AI extraction fails
 */
export async function extractKeywordsWithAI(
  abstract: string,
  title?: string
): Promise<string[]> {
  try {
    const prompt = `Extract 3-6 academic keywords from this research paper.

${title ? `Title: ${title}\n` : ""}
Abstract: ${abstract}

Extract the main topics, concepts, and themes that would be used as keywords/tags for this paper in an academic database. Return only the keywords as a list, using lowercase.`

    const result = await generateObject({
      model: gateway("openai/gpt-4o-mini"),
      schema: z.object({
        keywords: z.array(z.string()).describe("List of 3-6 academic keywords extracted from the paper"),
      }),
      prompt,
    })

    const keywords = result.object.keywords
      .map((k: string) => k.toLowerCase().trim())
      .filter((k: string) => k.length > 2 && k.length < 50)
      .slice(0, 6) // Max 6 keywords

    console.log("[v0] AI extracted keywords:", keywords)
    return keywords
  } catch (error) {
    console.error("[v0] AI keyword extraction error:", error)
    return []
  }
}
