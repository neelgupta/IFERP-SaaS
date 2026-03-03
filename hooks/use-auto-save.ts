"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useDebounce } from "@/hooks/use-debounce"

interface AutoSaveOptions {
  debounceMs?: number
  onSave?: (draftId: string | null) => void
  onError?: (error: Error) => void
  enabled?: boolean
  initialDraftId?: string | null  // Pass existing draftId from URL when editing
}

interface AutoSaveData {
  draftId?: string | null
  conferenceId?: string
  conferenceName?: string
  conferenceAcronym?: string
  submissionType?: string
  trackId?: string
  formData?: Record<string, unknown>
  authors?: Array<Record<string, unknown>>
  files?: Record<string, unknown>
  services?: string[]
  currentStep?: number
}

interface AutoSaveState {
  isSaving: boolean
  lastSavedAt: Date | null
  draftId: string | null
  error: string | null
}

export function useAutoSave(options: AutoSaveOptions = {}) {
  const { debounceMs = 3000, onSave, onError, enabled = true, initialDraftId = null } = options

  const [state, setState] = useState<AutoSaveState>({
    isSaving: false,
    lastSavedAt: null,
    draftId: initialDraftId,  // Use initialDraftId if provided (e.g., from URL when editing)
    error: null,
  })

  const [pendingData, setPendingData] = useState<AutoSaveData | null>(null)
  const debouncedData = useDebounce(pendingData, debounceMs)
  const abortControllerRef = useRef<AbortController | null>(null)
  const isMountedRef = useRef(true)

  // Save function
  const saveDraft = useCallback(async (data: AutoSaveData) => {
    console.log("[v0] useAutoSave.saveDraft called with data:", data)
    if (!enabled || !data) return

    // Cancel any pending save
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    abortControllerRef.current = new AbortController()

    console.log("[v0] useAutoSave.saveDraft setting isSaving=true")
    setState((prev) => ({ ...prev, isSaving: true, error: null }))

    try {
      const response = await fetch("/api/submissions/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: abortControllerRef.current.signal,
        credentials: "include", // Ensure cookies are sent for auth
      })
      
      console.log("[v0] Draft API response status:", response.status)

      if (!response.ok) {
        const errorBody = await response.text()
        console.error("[v0] Draft API error:", response.status, errorBody)
        throw new Error(`Failed to save draft: ${response.status} - ${errorBody}`)
      }

      const result = await response.json()

      if (isMountedRef.current) {
        console.log("[v0] useAutoSave.saveDraft success, setting state")
        setState((prev) => ({
          ...prev,
          isSaving: false,
          lastSavedAt: new Date(),
          draftId: result.draftId,
          error: null,
        }))
        console.log("[v0] useAutoSave.saveDraft calling onSave callback")
        onSave?.(result.draftId)
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return // Ignore abort errors
      }

      if (isMountedRef.current) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error"
        setState((prev) => ({
          ...prev,
          isSaving: false,
          error: errorMessage,
        }))
        onError?.(error instanceof Error ? error : new Error(errorMessage))
      }
    }
  }, [enabled, onSave, onError])

  // Auto-save when debounced data changes
  useEffect(() => {
    if (debouncedData && enabled) {
      saveDraft(debouncedData)
    }
  }, [debouncedData, enabled, saveDraft])

  // Sync draftId when initialDraftId is provided (e.g., when editing an existing draft)
  // This runs once on mount to ensure the URL draftId takes priority
  useEffect(() => {
    if (initialDraftId) {
      setState((prev) => ({ ...prev, draftId: initialDraftId }))
    }
  }, [initialDraftId])

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  // Queue data for saving (will be debounced)
  const queueSave = useCallback((data: AutoSaveData) => {
    setPendingData({ ...data, draftId: state.draftId })
  }, [state.draftId])

  // Force immediate save (bypasses debounce)
  const saveNow = useCallback(async (data: AutoSaveData) => {
    await saveDraft({ ...data, draftId: state.draftId })
  }, [saveDraft, state.draftId])

  // Load existing draft
  const loadDraft = useCallback(async (conferenceId?: string) => {
    try {
      const params = new URLSearchParams()
      if (conferenceId) params.set("conferenceId", conferenceId)

      const response = await fetch(`/api/submissions/draft?${params}`)
      if (!response.ok) {
        throw new Error("Failed to load draft")
      }

      const result = await response.json()
      if (result.draft) {
        setState((prev) => ({
          ...prev,
          draftId: result.draft.id,
          lastSavedAt: result.draft.lastSavedAt ? new Date(result.draft.lastSavedAt) : null,
        }))
      }
      return result.draft
    } catch (error) {
      console.error("Load draft error:", error)
      return null
    }
  }, [])

  // Mark draft as submitted (delete the draft)
  const markSubmitted = useCallback(async () => {
    // Use state.draftId or fall back to initialDraftId (from URL when editing)
    const draftIdToDelete = state.draftId || initialDraftId
    console.log("[v0] markSubmitted called with draftId:", draftIdToDelete)
    if (!draftIdToDelete) {
      console.log("[v0] markSubmitted: No draftId to delete")
      return
    }

    try {
      console.log("[v0] markSubmitted: Deleting draft", draftIdToDelete)
      const response = await fetch(`/api/submissions/draft?draftId=${draftIdToDelete}`, {
        method: "DELETE",
      })
      console.log("[v0] markSubmitted: Delete response status", response.status)
      setState((prev) => ({ ...prev, draftId: null }))
    } catch (error) {
      console.error("[v0] markSubmitted error:", error)
    }
  }, [state.draftId, initialDraftId])

  return {
    ...state,
    queueSave,
    saveNow,
    loadDraft,
    markSubmitted,
  }
}
