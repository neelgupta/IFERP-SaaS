import { generateText, Output } from "ai"
import { z } from "zod"

export const maxDuration = 30

const trackSuggestionSchema = z.object({
  suggestedTracks: z.array(
    z.object({
      trackId: z.string(),
      trackName: z.string(),
      confidence: z.number(),
      reason: z.string(),
    })
  ),
  primaryTrackId: z.string().nullable(),
})

export async function POST(request: Request) {
  try {
    const { title, abstract, keywords, tracks } = await request.json()

    if (!title || !abstract || !tracks || tracks.length === 0) {
      return Response.json(
        { error: "Title, abstract, and tracks are required" },
        { status: 400 }
      )
    }

    // Build tracks description for the prompt
    const tracksDescription = tracks
      .map((t: { id: string; name: string; description?: string }) => 
        `- ID: "${t.id}", Name: "${t.name}"${t.description ? `, Description: ${t.description}` : ""}`
      )
      .join("\n")

    const result = await generateText({
      model: "openai/gpt-4o-mini",
      temperature: 0,
      output: Output.object({ schema: trackSuggestionSchema }),
      prompt: `You are an academic conference track classifier. Analyze the following paper and determine which conference track(s) it best fits into.

PAPER TITLE: ${title}

PAPER ABSTRACT: ${abstract}

KEYWORDS: ${keywords || "Not provided"}

AVAILABLE TRACKS:
${tracksDescription}

Instructions:
1. Analyze the paper's topic, methodology, and focus areas
2. Match it against the available tracks
3. Return up to 3 most relevant tracks, ranked by confidence (0.0 to 1.0)
4. Only include tracks with confidence > 0.5
5. Provide a brief reason for each suggestion
6. Set primaryTrackId to the track with highest confidence, or null if no good match

Return your analysis as structured JSON.`,
    })

    const suggestions = result.output

    // Map the suggestions to include track details and filter out low-confidence tracks
    const enrichedSuggestions = suggestions.suggestedTracks
      .filter((s) => s.confidence >= 0.3)
      .sort((a, b) => b.confidence - a.confidence)
      .map((s) => {
        const track = tracks.find((t: { id: string }) => t.id === s.trackId)
        return {
          ...s,
          trackName: track?.name || s.trackName,
        }
      })

    // Only set primaryTrackId if the top suggestion has confidence >= 0.5
    const validPrimary = enrichedSuggestions.length > 0 && enrichedSuggestions[0].confidence >= 0.5
      ? enrichedSuggestions[0].trackId
      : null

    return Response.json({
      suggestedTracks: enrichedSuggestions,
      primaryTrackId: validPrimary,
    })
  } catch (error) {
    console.error("Track suggestion error:", error)
    return Response.json(
      { error: "Failed to suggest track" },
      { status: 500 }
    )
  }
}
