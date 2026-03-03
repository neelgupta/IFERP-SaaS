import useSWR from "swr"

interface ConferenceTrack {
  id: string
  name: string
}

export interface Conference {
  id: string
  name: string
  acronym: string
  submissionDeadline: string
  startDate: string
  endDate?: string
  reviewDeadline?: string
  registrationDeadline?: string
  earlyBirdDeadline?: string
  status: "DRAFT" | "SUBMISSIONS_OPEN" | "UNDER_REVIEW" | "REGISTRATION_OPEN" | "IN_PROGRESS" | "ONGOING" | "UPCOMING" | "COMPLETED" | "CANCELLED" | "ARCHIVED"
  websiteUrl?: string
  tracks: ConferenceTrack[]
  description?: string
  city?: string
  country?: string
  venue?: string
  logoUrl?: string
  bannerUrl?: string
  registrationFee?: number
  earlyBirdFee?: number
  currency?: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

/**
 * Fetches real conferences from the /api/conferences endpoint.
 * Maps the API response to the Conference interface expected by components.
 */
export function useConferences() {
  const { data, error, isLoading, mutate } = useSWR("/api/conferences?status=all", fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 60000,
  })

  const conferences: Conference[] = (data?.conferences || []).map(
    (conf: Record<string, unknown>) => ({
      id: conf.id,
      name: conf.name,
      // The API returns slug as "shortName" - use it as the acronym
      acronym: (conf.shortName as string) || (conf.name as string),
      submissionDeadline: conf.submissionDeadline
        ? new Date(conf.submissionDeadline as string).toISOString().split("T")[0]
        : "",
      startDate: conf.startDate
        ? new Date(conf.startDate as string).toISOString().split("T")[0]
        : "",
      endDate: conf.endDate
        ? new Date(conf.endDate as string).toISOString().split("T")[0]
        : undefined,
      reviewDeadline: conf.reviewDeadline
        ? new Date(conf.reviewDeadline as string).toISOString().split("T")[0]
        : undefined,
      registrationDeadline: conf.registrationDeadline
        ? new Date(conf.registrationDeadline as string).toISOString().split("T")[0]
        : undefined,
      earlyBirdDeadline: conf.earlyBirdDeadline
        ? new Date(conf.earlyBirdDeadline as string).toISOString().split("T")[0]
        : undefined,
      status: (conf.status as string) || "UPCOMING",
      websiteUrl: conf.websiteUrl || undefined,
      tracks: Array.isArray(conf.tracks)
        ? conf.tracks.map((t: unknown, i: number) => {
            if (typeof t === "string") return { id: t, name: t }
            const track = t as Record<string, string>
            return { id: track.id || `track-${i}`, name: track.name || track.label || `Track ${i + 1}` }
          })
        : [],
      description: conf.description || undefined,
      city: conf.city || undefined,
      country: conf.country || undefined,
      venue: conf.venue || undefined,
      logoUrl: conf.logoUrl || undefined,
      bannerUrl: conf.bannerUrl || undefined,
    })
  )

  return {
    conferences,
    isLoading,
    error,
    mutate,
  }
}
