"use client"

import { useState, useEffect } from "react"
import useSWR from "swr"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

// Hook to check if a feature flag is enabled
export function useFeatureFlag(key: string): boolean {
  const { data, error } = useSWR(`/api/public/feature-flags/${key}`, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 60000, // Cache for 1 minute
  })

  // Default to false (disabled) if loading or error
  if (error || !data) {
    return false
  }

  return data.enabled === true
}

// Hook to get multiple feature flags at once
export function useFeatureFlags(keys: string[]): Record<string, boolean> {
  const [flags, setFlags] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const fetchFlags = async () => {
      const results: Record<string, boolean> = {}

      await Promise.all(
        keys.map(async (key) => {
          try {
            const res = await fetch(`/api/public/feature-flags/${key}`)
            const data = await res.json()
            results[key] = data.enabled === true
          } catch {
            results[key] = false
          }
        }),
      )

      setFlags(results)
    }

    fetchFlags()
  }, [keys.join(",")])

  return flags
}

// Feature flag keys as constants
export const FEATURE_FLAGS = {
  SIDEBAR_TOOLTIPS: "SIDEBAR_TOOLTIPS",
  NEW_SUBMISSION_WORKFLOW: "NEW_SUBMISSION_WORKFLOW",
  BLIND_REVIEW_MODE: "BLIND_REVIEW_MODE",
  VIRTUAL_EVENT_CHALLENGES: "VIRTUAL_EVENT_CHALLENGES",
  AUTO_CERTIFICATE_GENERATION: "AUTO_CERTIFICATE_GENERATION",
} as const

export type FeatureFlagKey = keyof typeof FEATURE_FLAGS
