import { generateText, Output } from "ai"
import { z } from "zod"

// SDG Reference Data
const SDG_GOALS = [
  { id: 1, name: "No Poverty", color: "#E5243B" },
  { id: 2, name: "Zero Hunger", color: "#DDA63A" },
  { id: 3, name: "Good Health & Well-being", color: "#4C9F38" },
  { id: 4, name: "Quality Education", color: "#C5192D" },
  { id: 5, name: "Gender Equality", color: "#FF3A21" },
  { id: 6, name: "Clean Water & Sanitation", color: "#26BDE2" },
  { id: 7, name: "Affordable & Clean Energy", color: "#FCC30B" },
  { id: 8, name: "Decent Work & Economic Growth", color: "#A21942" },
  { id: 9, name: "Industry, Innovation & Infrastructure", color: "#FD6925" },
  { id: 10, name: "Reduced Inequalities", color: "#DD1367" },
  { id: 11, name: "Sustainable Cities & Communities", color: "#FD9D24" },
  { id: 12, name: "Responsible Consumption & Production", color: "#BF8B2E" },
  { id: 13, name: "Climate Action", color: "#3F7E44" },
  { id: 14, name: "Life Below Water", color: "#0A97D9" },
  { id: 15, name: "Life on Land", color: "#56C02B" },
  { id: 16, name: "Peace, Justice & Strong Institutions", color: "#00689D" },
  { id: 17, name: "Partnerships for the Goals", color: "#19486A" },
]

const sdgResponseSchema = z.object({
  matchedSdgs: z.array(
    z.object({
      id: z.number(),
      confidence: z.number(),
      reason: z.string(),
    })
  ),
  primarySdgId: z.number().nullable(),
})

export async function POST(req: Request) {
  try {
    const { title, abstract, keywords } = await req.json()

    if (!title && !abstract) {
      return Response.json(
        { error: "Title or abstract is required for SDG detection" },
        { status: 400 }
      )
    }

    const paperContent = `
Title: ${title || "Not provided"}

Abstract: ${abstract || "Not provided"}

Keywords: ${keywords || "Not provided"}
`.trim()

    const systemPrompt = `You are an expert at analyzing academic papers and identifying their alignment with the United Nations Sustainable Development Goals (SDGs).

The 17 SDGs are:
${SDG_GOALS.map((g) => `${g.id}. ${g.name}`).join("\n")}

Analyze the provided paper information and identify which SDGs the research aligns with.

Rules:
- Only include SDGs with clear, direct relevance (confidence > 0.6)
- Maximum 3 SDGs per paper
- Provide a brief reason (1-2 sentences) for each match
- If no SDG is relevant, return an empty array
- Set primarySdgId to the most relevant SDG, or null if none match`

    const { output } = await generateText({
      model: "openai/gpt-4o-mini",
      output: Output.object({
        schema: sdgResponseSchema,
      }),
      system: systemPrompt,
      prompt: paperContent,
    })

    // Enrich response with SDG metadata
    const enrichedSdgs = (output?.matchedSdgs || []).map((sdg) => {
      const sdgInfo = SDG_GOALS.find((g) => g.id === sdg.id)
      return {
        ...sdg,
        name: sdgInfo?.name || `SDG ${sdg.id}`,
        color: sdgInfo?.color || "#666666",
      }
    })

    return Response.json({
      success: true,
      data: {
        matchedSdgs: enrichedSdgs,
        primarySdgId: output?.primarySdgId || null,
      },
    })
  } catch (error) {
    console.error("[SDG Detection] Error:", error)
    return Response.json(
      { error: "Failed to detect SDG alignment" },
      { status: 500 }
    )
  }
}
